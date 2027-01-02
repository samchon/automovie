import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sameExact } from "../../../../internal/test/part-changes/exactValue";
import { comparePartProducts } from "../../../../internal/test/part-changes/comparePartProducts";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDoor } from "../../../../templates/architecture/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeFloorHazardPatch } from "../../../../templates/architecture/AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypeAshtray } from "../../../../templates/props/AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeBanknote } from "../../../../templates/props/AutoMovieArchetypeBanknote";

const GEOMETRY_EVENTS = [
  "partModel.compile",
  "partModel.forms",
  "partModel.drawing",
  "partModel.surface",
  "partModel.assemblePart",
  "partModel.assembleUseStructure",
] as const;
const MASS_EVENTS = ["partModel.mass", "partModel.bodyMass", "partModel.finishMass"] as const;
const BASE = "#ffffff";
const EDITED = "#13579b";
const ID = "thing";

interface ISpecimen {
  readonly name: string;
  readonly build: (color: string) => IAutoMoviePartAssembly;
  readonly resize: (color: string) => IAutoMoviePartAssembly;
  readonly resizedAxis: "x" | "y" | "z";
  readonly resizedSize: number;
}

const specimens: readonly ISpecimen[] = [
  {
    name: "ashtray",
    build: (color) => AutoMovieArchetypeAshtray.part({ color }),
    resize: (color) => AutoMovieArchetypeAshtray.part({ diameter: 0.12, color }),
    resizedAxis: "x",
    resizedSize: 0.12,
  },
  {
    name: "banknote",
    build: (color) => AutoMovieArchetypeBanknote.part({ colors: { note: color } }),
    resize: (color) => AutoMovieArchetypeBanknote.part({ length: 0.18, colors: { note: color } }),
    resizedAxis: "x",
    resizedSize: 0.18,
  },
  {
    name: "door",
    build: (color) => AutoMovieArchetypeDoor.part({ kind: "hinged", hinge: "left", hardware: "knob", colors: { leaf: color } }),
    resize: (color) => AutoMovieArchetypeDoor.part({ kind: "hinged", hinge: "left", hardware: "knob", width: 1.0, colors: { leaf: color } }),
    resizedAxis: "x",
    resizedSize: 1.1,
  },
  {
    name: "floor-hazard",
    build: (color) =>
      AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign", width: 0.3, colors: { warning: color } }),
    resize: (color) =>
      AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign", width: 0.4, colors: { warning: color } }),
    resizedAxis: "x",
    resizedSize: 0.4,
  },
];

type Coats = NonNullable<IAutoMoviePartUse["coats"]>;

const EXPECTED_WARNINGS: Readonly<Record<string, readonly { kind: string; path: string; value: unknown; reason: string }[]>> = {
  ashtray: [],
  banknote: [],
  door: [{
    kind: "unsupported",
    path: "$.root.uses.head.element.roughness",
    value: "head",
    reason: "Neither the material nor the part states the roughness of head, jamb-left, jamb-right, pull-grip, pull-stem, push-grip, push-stem, latchBolt, leaf. Drawn with 0.8, which is no measurement.",
  }],
  "floor-hazard": [{
    kind: "unsupported",
    path: "$.root.uses.back.uses.panel.element.roughness",
    value: "panel",
    reason: "Neither the material nor the part states the roughness of panel, warning, cap, handle, handle-post-left, handle-post-right. Drawn with 0.8, which is no measurement.",
  }],
};

function useOf(part: IAutoMoviePartAssembly, coats?: Coats): IAutoMoviePartUse {
  return AutoMovieArchetypePart.use(part, coats === undefined ? {} : { coats });
}

function shown(result: ReturnType<AutoMovieCompiler["parts"]["appearance"]>) {
  if (result.value === null)
    throw new Error(JSON.stringify(result.success ? result.warnings : result.errors));
  return result.value;
}

/** Read every product and the appearance with the same public requests, keeping ordered findings. */
function readAll(compiler: AutoMovieCompiler, part: IAutoMoviePartAssembly, coats?: Coats) {
  const products = readPartProducts(compiler, useOf(part, coats));
  const appearance = compiler.parts.appearance(ID);
  return { products, appearance };
}

function compareAll(expected: ReturnType<typeof readAll>, actual: ReturnType<typeof readAll>): void {
  const comparison = comparePartProducts(expected.products, actual.products);
  for (const [field, differences] of Object.entries(comparison))
    assert.deepEqual(differences, [], `products.${field}`);
  assert.ok(sameExact(expected.appearance, actual.appearance), "appearance and its findings differ");
}

function countEvents(events: readonly string[], names: readonly string[]): number {
  return events.filter((name) => names.includes(name)).length;
}

for (const specimen of specimens)
  test(`${specimen.name} recolours without geometry or mass rebuilds and matches a cold identical request`, () => {
    const events: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") events.push(name);
      },
    });
    const before = readAll(compiler, specimen.build(BASE));
    assert.deepEqual(before.products.errors, []);
    assert.deepEqual(before.products.warnings, EXPECTED_WARNINGS[specimen.name]!);
    assert.equal(before.appearance.success, true);
    const beforeColor = shown(before.appearance).materials.filter((material) => material.baseColor.hex === BASE);
    assert.ok(beforeColor.length > 0);
    const paintedOccurrences = shown(before.appearance).parts.filter(
      (part) => part.material !== null && beforeColor.some((material) => material.id === part.material),
    ).length;
    assert.ok(paintedOccurrences > 0);

    events.length = 0;
    const edited = readAll(compiler, specimen.build(EDITED));
    assert.equal(countEvents(events, GEOMETRY_EVENTS), 0, JSON.stringify(events));
    assert.equal(countEvents(events, MASS_EVENTS), 0, JSON.stringify(events));
    assert.ok(events.some((name) => name === "partModel.look" || name === "partModel.appearance" || name === "partModel.draw"));
    const editedMaterials = shown(edited.appearance).materials.filter((material) => material.baseColor.hex === EDITED);
    assert.ok(editedMaterials.length > 0);
    assert.equal(
      shown(edited.appearance).parts.filter(
        (part) => part.material !== null && editedMaterials.some((material) => material.id === part.material),
      ).length,
      paintedOccurrences,
      "every intended painted occurrence changes and no other occurrence does",
    );

    // Identical cold request supplies the complete expected edited output and ordered findings.
    const coldEvents: string[] = [];
    using cold = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") coldEvents.push(name);
      },
    });
    const coldEdited = readAll(cold, specimen.build(EDITED));
    compareAll(edited, coldEdited);
    assert.ok(countEvents(coldEvents, GEOMETRY_EVENTS) > 0, "cold edited request rebuilds geometry");
    assert.ok(countEvents(coldEvents, MASS_EVENTS) > 0, "cold edited request rebuilds mass");

    // A pin taken after the edit replays the same appearance and physical products.
    const pin = compiler.pin();
    try {
      const pinnedAppearance = pin.parts.appearance(ID);
      assert.ok(sameExact(pinnedAppearance, edited.appearance));
      const ref = { target: "part-model" as const, id: ID };
      assert.ok(sameExact(
        pin.model.product(ref, { type: "solids" }),
        compiler.model.product(ref, { type: "solids" }),
      ), "pinned solids");
      assert.ok(sameExact(
        pin.model.product(ref, { type: "properties" }),
        compiler.model.product(ref, { type: "properties" }),
      ), "pinned properties");
      assert.ok(sameExact(
        pin.model.product(ref, { type: "masses" }),
        compiler.model.product(ref, { type: "masses" }),
      ), "pinned masses");
      assert.ok(sameExact(
        pin.model.product(ref, { type: "restExtent" }),
        compiler.model.product(ref, { type: "restExtent" }),
      ), "pinned restExtent");
    } finally {
      pin.release();
    }

    // An invalid coat reports every unknown path in declaration order and still paints the valid ones.
    const invalid = readAll(compiler, specimen.build(EDITED), {
      unknownZ: "#ff0000",
      ".": { color: "#123456", roughness: 0.25, opacity: 0.75, metallic: 0.5 },
      unknownA: "#00ff00",
    });
    assert.ok(invalid.products.errors.length >= 2, JSON.stringify(invalid.products.errors));
    const paths = invalid.products.errors.map(({ path, value }) => `${path}:${String(value)}`);
    assert.ok(paths.some((entry) => entry.includes("unknownZ")), JSON.stringify(paths));
    assert.ok(paths.some((entry) => entry.includes("unknownA")), JSON.stringify(paths));
    assert.ok(paths.findIndex((entry) => entry.includes("unknownZ")) < paths.findIndex((entry) => entry.includes("unknownA")),
      "invalid coat findings keep declaration order");

    // Dimensional positive control with the colour held fixed rebuilds and changes the predicted size.
    events.length = 0;
    const resized = readAll(compiler, specimen.resize(BASE));
    assert.ok(countEvents(events, GEOMETRY_EVENTS) > 0, "dimensional edit rebuilds geometry");
    assert.ok(sameExact(
      shown(resized.appearance).materials.some((material) => material.baseColor.hex === EDITED),
      false,
    ));
    assert.ok(sameExact(
      shown(resized.appearance).materials.some((material) => material.baseColor.hex === BASE),
      true,
    ));
    assert.ok(
      Math.abs((resized.products.bounds?.size[specimen.resizedAxis] ?? 0) - specimen.resizedSize) <=
        8 * Number.EPSILON * specimen.resizedSize,
      `${specimen.name} resized ${specimen.resizedAxis}: ${resized.products.bounds?.size[specimen.resizedAxis]}`,
    );
    assert.notDeepEqual(resized.products.solids, edited.products.solids);
  });

test("coats over repeated referenced leaves reuse the shared definition, compare warm to cold and reject unknown paths", () => {
  const events: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") events.push(name);
    },
  });
  const tile = AutoMovieArchetypePart.model("tile", AutoMovieArchetypePart.use(AutoMovieArchetypeBanknote.part()));
  const make = (coats: Readonly<Record<string, string | { color: string; roughness: number; opacity: number; metallic: number }>>) =>
    AutoMovieArchetypePart.model("rack", AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.assemble({
        base: "floor",
        uses: {
          floor: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({})),
          unit: AutoMovieArchetypePart.use(
            { type: "reference", target: "part-model", id: "tile" },
            {
              copies: [
                { key: "left", frame: { xyz: [-0.3, 0, 0], xyzw: [0, 0, 0, 1] } },
                { key: "right", frame: { xyz: [0.3, 0, 0], xyzw: [0, 0, 0, 1] } },
              ],
              coats,
            },
          ),
        },
        joins: {},
      }),
    ));
  const read = (target: AutoMovieCompiler) => {
    const ref = { target: "part-model", id: "rack" } as const;
    const appearance = target.parts.appearance("rack");
    const solids = target.model.product(ref, { type: "solids" });
    const properties = target.model.product(ref, { type: "properties" });
    const restExtent = target.model.product(ref, { type: "restExtent" });
    return { appearance, solids, properties, restExtent };
  };
  assert.ok(compiler.parts.replace([tile, make({ note: BASE })]).success);
  const before = read(compiler);
  assert.equal(before.appearance.success, true);
  const baseMaterials = shown(before.appearance).materials.filter((material) => material.baseColor.hex === BASE);
  const painted = shown(before.appearance).parts.filter(
    (part) => part.material !== null && baseMaterials.some((material) => material.id === part.material),
  ).length;
  assert.ok(painted > 0);
  events.length = 0;
  assert.ok(compiler.parts.update(make({
    note: { color: EDITED, roughness: 0.2, opacity: 0.8, metallic: 0.4 },
  })).success);
  const after = read(compiler);
  assert.equal(after.appearance.success, true);
  assert.equal(countEvents(events, GEOMETRY_EVENTS), 0, JSON.stringify(events));
  assert.equal(countEvents(events, MASS_EVENTS), 0, JSON.stringify(events));
  const editedMaterials = shown(after.appearance).materials.filter((material) => material.baseColor.hex === EDITED);
  assert.ok(editedMaterials.length > 0);
  for (const material of editedMaterials) {
    assert.equal(material.roughness, 0.2);
    assert.equal(material.opacity, 0.8);
    assert.equal(material.metallic, 0.4);
  }
  assert.equal(
    shown(after.appearance).parts.filter(
      (part) => part.material !== null && editedMaterials.some((material) => material.id === part.material),
    ).length,
    painted,
  );
  const coldEvents: string[] = [];
  using cold = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") coldEvents.push(name);
    },
  });
  assert.ok(cold.parts.replace([
    tile,
    make({ note: { color: EDITED, roughness: 0.2, opacity: 0.8, metallic: 0.4 } }),
  ]).success);
  const coldRead = read(cold);
  assert.ok(sameExact(coldRead, after), "warm and cold complete outputs and ordered findings match");
  assert.ok(countEvents(coldEvents, GEOMETRY_EVENTS) > 0);
  assert.ok(countEvents(coldEvents, MASS_EVENTS) > 0);

  // Invalid coat paths are reported in declaration order while the valid colour is applied.
  events.length = 0;
  assert.ok(compiler.parts.update(make({
    unknownZ: "#ff0000",
    note: { color: "#224466", roughness: 0.3, opacity: 0.9, metallic: 0.2 },
    unknownA: "#00ff00",
  })).success);
  const invalid = read(compiler);
  assert.equal(countEvents(events, GEOMETRY_EVENTS), 0, JSON.stringify(events));
  assert.equal(countEvents(events, MASS_EVENTS), 0, JSON.stringify(events));
  assert.equal(invalid.appearance.success, false);
  const errors = invalid.appearance.success ? [] : invalid.appearance.errors;
  assert.ok(errors.length >= 2, JSON.stringify(errors));
  const paths = errors.map(({ path, value }) => `${path}:${String(value)}`);
  assert.ok(paths.some((entry) => entry.includes("unknownZ")), JSON.stringify(paths));
  assert.ok(paths.some((entry) => entry.includes("unknownA")), JSON.stringify(paths));
  assert.ok(paths.findIndex((entry) => entry.includes("unknownZ")) < paths.findIndex((entry) => entry.includes("unknownA")));
  assert.ok(shown(invalid.appearance).materials.some((material) => material.baseColor.hex === "#224466"));
  assert.ok(sameExact(invalid.solids, after.solids));
});
