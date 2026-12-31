import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../../internal/test/archetypes/requireArchetypeFixture";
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
const EDITED = "#13579b";

interface ISpecimen {
  readonly name: string;
  readonly build: (color: string) => IAutoMoviePartAssembly;
  readonly resize: () => IAutoMoviePartAssembly;
}

const specimens: readonly ISpecimen[] = [
  {
    name: "ashtray",
    build: (color) => AutoMovieArchetypeAshtray.part({ color }),
    resize: () => AutoMovieArchetypeAshtray.part({ diameter: 0.12 }),
  },
  {
    name: "banknote",
    build: (color) => AutoMovieArchetypeBanknote.part({ colors: { note: color } }),
    resize: () => AutoMovieArchetypeBanknote.part({ length: 0.18 }),
  },
  {
    name: "door",
    build: (color) => AutoMovieArchetypeDoor.part({ colors: { leaf: color } }),
    resize: () => AutoMovieArchetypeDoor.part({ width: 0.9 }),
  },
  {
    name: "floor-hazard",
    build: (color) =>
      AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign", width: 0.3, colors: { warning: color } }),
    resize: () => AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign", width: 0.4 }),
  },
];

for (const specimen of specimens)
  test(`${specimen.name} recolours without geometry or mass rebuilds`, () => {
    const events: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") events.push(name);
      },
    });
    const ref = { target: "part-model", id: specimen.name } as const;
    const register = (part: IAutoMoviePartAssembly) => {
      requireArchetypeFixture(compiler.parts.replace([
        AutoMovieArchetypePart.model(specimen.name, AutoMovieArchetypePart.use(part)),
      ]));
    };
    const read = () => {
      const picture = requireArchetypeFixture(compiler.parts.appearance(specimen.name));
      const solids = requireArchetypeFixture(compiler.model.product(ref, { type: "solids" }));
      const props = requireArchetypeFixture(compiler.model.product(ref, { type: "properties" }));
      const masses = requireArchetypeFixture(compiler.model.product(ref, { type: "masses" }));
      const bounds = requireArchetypeFixture(compiler.model.product(ref, { type: "restExtent" }));
      return { picture, solids, props, masses, bounds };
    };
    register(specimen.build("#ffffff"));
    const before = read();
    events.length = 0;
    register(specimen.build(EDITED));
    const edited = read();
    assert.deepEqual(events.filter((name) => (GEOMETRY_EVENTS as readonly string[]).includes(name)), []);
    assert.deepEqual(events.filter((name) => (MASS_EVENTS as readonly string[]).includes(name)), []);
    assert.ok(
      events.some((name) => name === "partModel.look" || name === "partModel.appearance" || name === "partModel.draw"),
      JSON.stringify(events),
    );
    assert.deepEqual(edited.solids, before.solids);
    assert.deepEqual(edited.props, before.props);
    assert.deepEqual(edited.masses, before.masses);
    assert.deepEqual(edited.bounds, before.bounds);
    assert.notDeepEqual(edited.picture, before.picture);
    assert.ok(edited.picture.materials.some((material) => material.baseColor.hex === EDITED));

    // Cold build of the edited declaration does the geometry and mass work that the warm edit skipped.
    const coldEvents: string[] = [];
    using cold = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") coldEvents.push(name);
      },
    });
    requireArchetypeFixture(cold.parts.replace([
      AutoMovieArchetypePart.model(specimen.name, AutoMovieArchetypePart.use(specimen.build(EDITED))),
    ]));
    requireArchetypeFixture(cold.parts.appearance(specimen.name));
    requireArchetypeFixture(cold.model.product(ref, { type: "properties" }));
    assert.ok(coldEvents.some((name) => (GEOMETRY_EVENTS as readonly string[]).includes(name)));
    assert.ok(coldEvents.some((name) => (MASS_EVENTS as readonly string[]).includes(name)));

    // Dimensional edit is the positive control that rebuilds geometry.
    events.length = 0;
    register(specimen.resize());
    requireArchetypeFixture(compiler.parts.appearance(specimen.name));
    assert.ok(events.some((name) => (GEOMETRY_EVENTS as readonly string[]).includes(name)));
  });

test("coats over repeated referenced leaves reuse the shared definition", () => {
  const events: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") events.push(name);
    },
  });
  const tile = AutoMovieArchetypePart.model("tile", AutoMovieArchetypePart.use(AutoMovieArchetypeBanknote.part()));
  const make = (color: string) => AutoMovieArchetypePart.model("rack", AutoMovieArchetypePart.use(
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
            coats: { note: color },
          },
        ),
      },
      joins: {},
    }),
  ));
  requireArchetypeFixture(compiler.parts.replace([tile, make("#ffffff")]));
  const ref = { target: "part-model", id: "rack" } as const;
  requireArchetypeFixture(compiler.parts.appearance("rack"));
  const before = requireArchetypeFixture(compiler.model.product(ref, { type: "solids" }));
  events.length = 0;
  requireArchetypeFixture(compiler.parts.update(make(EDITED)));
  const after = requireArchetypeFixture(compiler.parts.appearance("rack"));
  assert.deepEqual(events.filter((name) => (GEOMETRY_EVENTS as readonly string[]).includes(name)), []);
  assert.deepEqual(events.filter((name) => (MASS_EVENTS as readonly string[]).includes(name)), []);
  assert.deepEqual(requireArchetypeFixture(compiler.model.product(ref, { type: "solids" })), before);
  assert.ok(after.materials.some((material) => material.baseColor.hex === EDITED));
});
