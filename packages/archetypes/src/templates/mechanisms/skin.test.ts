import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { expectTypeOf, test } from "vitest";

import { AutoMovieArchetypePart, AutoMovieArchetypeSkin } from "../../index";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";

test("a drawn skin follows both boards and offers no contact", () => {
  const shape = AutoMovieArchetypeSkin.declare({
    outcome: "drawn",
    web: {
      lines: ["front", "back"].map((board) => [
        { at: AutoMovieArchetypePart.ref(board, "left") }, { at: AutoMovieArchetypePart.ref(board, "right") },
      ]),
    },
  });
  assert.equal(shape.contact, "none");
  assert.ok(!("leaf" in shape));
  assert.deepEqual(shape.web.lines.map((line) => line.map((point) => point.at.use)),
    [["front", "front"], ["back", "back"]]);
});

const specimen = {
  leaf: {
    element: {
      shape: { type: "box", width: 0.1, height: 0.2, depth: 0.001 },
      material: "cloth", weight: { type: "measured", kg: 0.01 },
    },
    ports: { held: { accepts: "base", frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] } } },
  },
  along: "y", source: "Test specimen",
} as const;

test("skin sheet only stretches along yarns with stated stiffness when held", () => {
  type Stretched = Extract<AutoMovieArchetypeSkin.Input, { outcome: "stretched" }>;
  expectTypeOf<{ bending: number; warp: number }>().not.toMatchTypeOf<Stretched["fabric"]>();
  expectTypeOf<{ bending: number; weft: number }>().not.toMatchTypeOf<Stretched["fabric"]>();
  const input = specimen;
  for (const mode of [
    { outcome: "hanging", fabric: { bending: 0.001 } },
    { outcome: "stretched", fabric: { bending: 0.001, warp: 10, weft: 20 } },
  ] as const) {
    const result = AutoMovieArchetypeSkin.declare({ ...input, ...mode });
    assert.equal(result.contact, "sheet");
    assert.deepEqual(result.leaf.yields, { type: "sheet", along: "y", source: input.source, fabric: mode.fabric });
    const fixture = openPartFixture({ panel: hang(result.leaf) });
    try {
      const sheets = requireArchetypeFixture(fixture.compiler.model.product(
        { target: "part-model", id: "panel" }, { type: "yields" },
      ));
      const [sheet] = Object.values(sheets);
      assert.equal(Object.keys(sheets).length, 1);
      assert.ok(sheet?.type === "sheet");
      assert.deepEqual(sheet.fabric, mode.fabric);
      assert.equal(sheet.along, "y");
      assert.equal(sheet.held.length, 1);
    } finally {
      fixture.close();
    }
  }
});

const hook = { accepts: "support", frame: { xyz: [0.3, 0.5, 0], xyzw: [0, 0, 0, 1] } } as const;

function hang(leaf: IAutoMoviePartLeaf) {
  return AutoMovieArchetypePart.assemble({
    base: "rail",
    uses: { rail: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ hook })), towel: AutoMovieArchetypePart.use(leaf) },
    joins: { hang: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "hook"), AutoMovieArchetypePart.ref("towel", "held")) },
  });
}

test("skin sheet hangs from its fixed support without adding stretch", () => {
  const sheet = AutoMovieArchetypeSkin.declare({ ...specimen, outcome: "hanging", fabric: { bending: 0.001, damping: 0.02 } });
  assert.equal(sheet.contact, "sheet");
  const towel = hang(sheet.leaf);
  const fixture = openPartFixture({ towel, loose: sheet.leaf });
  try {
    const sheets = (id: string) => fixture.compiler.model.product({ target: "part-model", id }, { type: "yields" });
    const yields = Object.values(requireArchetypeFixture(sheets("towel")));
    assert.equal(yields.length, 1);
    const cloth = yields[0]!;
    assert.equal(cloth.type, "sheet");
    assert.deepEqual(cloth.fabric, { bending: 0.001, damping: 0.02 });
    assert.equal(cloth.along, "y");
    assert.equal(cloth.source, specimen.source);
    assert.equal(cloth.held.length, 1);
    const sites = requireArchetypeFixture(fixture.compiler.model.product(
      { target: "part-model", id: "towel" }, { type: "affordances" },
    ));
    const support = sites.find(({ id }) => id === cloth.held[0]);
    assert.ok(support);
    const { x, y, z } = support.frame.translation;
    assertTriple([x, y, z], hook.frame.xyz, "hook");
    const loose = sheets("loose");
    assert.ok(!loose.success, JSON.stringify(loose.value));
    assert.ok(loose.errors.some((error) =>
      error.domain === "compiler" && error.kind === "reference" && error.segments.at(-1) === "held"),
    JSON.stringify(loose.errors));
  } finally {
    fixture.close();
  }
});

test("skin sheet reports each invalid stretched yarn stiffness on its own axis", () => {
  for (const axis of ["warp", "weft"] as const) {
    const sheet = AutoMovieArchetypeSkin.declare({
      ...specimen, outcome: "stretched", fabric: { bending: 0.001, warp: 10, weft: 20, [axis]: 0 },
    });
    assert.equal(sheet.contact, "sheet");
    const result = AutoMovieGeometryModel.assemblePart({ id: "cloth", root: AutoMovieArchetypePart.use(hang(sheet.leaf)) });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ kind, segments, value }) => [kind, segments.slice(-3), value]),
      [["range", ["yields", "fabric", axis], 0]]);
  }
});
