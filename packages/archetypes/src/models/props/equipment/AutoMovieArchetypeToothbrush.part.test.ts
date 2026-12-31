import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { buildPart } from "../../../internal/test/archetypes/buildPart";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";

test("lays the reference toothbrush down at its size and mass", () =>
  assertObjectPart(AutoMovieArchetypeToothbrush.part(), {
    kg: 0.021,
    size: [0.011, 0.017, 0.185],
    tolerance: 2e-4,
  }));

test("holds a toothbrush by its handle and works with the tips of its tufts", () =>
  readObjects({ brush: AutoMovieArchetypeToothbrush.part() }, ({ site }) => {
    assertTriple(site("brush", "grip").at, [0, 0.0055, 0.0785], "middle of the handle");
    const face = site("brush", "face");
    assertTriple(face.at, [0, 0.017, 0.171], "middle of the head");
    assertTriple(face.out, [0, 1, 0], "the tufts stand up");
  }));

test("spreads the counted tufts of a toothbrush over its head", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [part, rows, tufts] of [
      [AutoMovieArchetypeToothbrush.part(), 3, 7],
      [AutoMovieArchetypeToothbrush.part({ tufts: 5, build: { rows: 2 } }), 2, 5],
    ] as const) {
      const brush = buildPart(compiler, part);
      assert.deepEqual(brush.told, []);
      const names = brush.parts.filter((id) => id.includes("tuft"));
      assert.equal(names.length, rows * tufts);
      for (let row = 1; row <= rows; row++)
        for (let tuft = 1; tuft <= tufts; tuft++)
          assert.ok(names.some((id) => id.includes(`tuft${row}At${tuft}`)));
    }
  } finally {
    compiler.close();
  }
  readObjects(
    { one: AutoMovieArchetypeToothbrush.part({ tufts: 1 }), two: AutoMovieArchetypeToothbrush.part({ tufts: 2 }) },
    ({ weigh }) => {
      // Two tufts of a row stand at equal ways to both sides of a single one.
      const [one, two] = [weigh("one"), weigh("two")];
      const more: number = two.mass - one.mass;
      const centre: number = (two.mass * two.centre[2] - one.mass * one.centre[2]) / more;
      assert.ok(Math.abs(centre - 0.171) <= 1e-6, `${centre}`);
    },
  );
});

test("draws the sizes of a toothbrush", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeToothbrush.part(drawn), {
    length: { band: trialBand(0.15, 0.2), read: ({ extent }) => extent.max.z },
    width: { band: trialBand(0.009, 0.014), read: ({ site }) => 2 * site("grip")[1] },
    headLength: {
      band: trialBand(0.02, 0.035),
      read: ({ extent, site }) => 2 * (extent.max.z - site("face")[2]),
    },
    headHeight: { band: trialBand(0.014, 0.02), read: ({ site }) => site("face")[1] },
  }));

test("weighs a toothbrush of the reference size by its plastic", () =>
  readObjects({ same: AutoMovieArchetypeToothbrush.part({ length: 0.185 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.021) <= 0.00021, `${mass} kg`);
  }));

test("binds measured squeeze to tuft in Toothbrush", () => {
  const squeeze = {
    type: "squeeze", area: 0.0002, greatest: 0.002, source: "indentation test",
    readings: [{ load: 2, depth: 0.0005 }, { load: 5, depth: 0.001 }],
  } as const;
  const part = AutoMovieArchetypeToothbrush.part({ tufts: 2, squeeze });
  for (const [rows, tufts] of [[1, 1], [2, 5], [3, 4]] as const) {
    const brush = AutoMovieArchetypeToothbrush.part({ build: { rows }, tufts, squeeze, headHeight: 0.019 });
    const laws = Object.values(partYields(brush));
    assert.equal(laws.length, rows * tufts);
    for (const law of laws) assert.deepEqual(law, squeeze);
    readObjects({ brush }, ({ site, extent }) => {
      assertTriple(site("brush", "face").at, [0, 0.019, 0.171], "bristle tips");
      assert.ok(Math.abs(extent("brush").max.y - 0.019) < 1e-9);
    });
  }
  const measured = Object.entries(partYields(part));
  assert.equal(measured.length, 2 * AutoMovieArchetypeToothbrush.BUILD.rows);
  for (const [name, value] of measured) {
    assert.match(name, /tuft/);
    assert.deepEqual(value, squeeze);
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeToothbrush.part())), []);
});

test("the rounded head has independent corner radii along its length and width", () => {
  for (const [width, headLength] of [[0.011, 0.028], [0.014, 0.036]] as const) {
    const brush = AutoMovieArchetypeToothbrush.part({ width, headLength, kg: 0.021 });
    assertHighDetailKeeps({ brush }, (_, name, appearance) => {
      const head = appearance.parts.find(({ id }) => id === "head" || id.startsWith("head:"));
      assert.ok(head?.geometry.type === "mesh", name);
      const positions = head.geometry.mesh.positions;
      const xs: number[] = [];
      const zs: number[] = [];
      for (let i = 0; i < positions.length; i += 3) {
        xs.push(positions[i]!);
        zs.push(positions[i + 2]!);
      }
      const x = Math.max(...xs);
      const z = Math.max(...zs);
      // At the long side the end arc takes 24% of the half length.
      // At the end of the head the arc takes 55% of the half width.
      for (const [u, v] of [[x, z - 0.12 * headLength], [x - 0.275 * width, z]] as const)
        assert.ok(xs.some((px, i) =>
          Math.abs(px - u) <= 1e-9 && Math.abs(zs[i]! - v) <= 1e-9),
        `missing head tangent at ${u}, ${v}`);
    });
  }
});
