import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeMoldedCrate } from "./AutoMovieArchetypeMoldedCrate";

test("lifts the published crate of 13 x 11 x 13 in and 3.2 lb under its rims", () => {
  const inch = 0.0254;
  assertObjectPart(AutoMovieArchetypeMoldedCrate.part(), {
    kg: 3.2 * 0.45359237,
    size: [13 * inch, 11 * inch, 13 * inch],
  });
  readObjects({ crate: AutoMovieArchetypeMoldedCrate.part() }, ({ site }) => {
    // Under the middle of the rim's wall, whose thickness is 0.06 of the side.
    const x: number = 0.5 * 13 * inch * (1 - 0.06);
    const z: number = 6.5 * inch - 0.065;
    for (const [name, left, front] of [
      ["frontLeftGrip", 1, 1],
      ["frontRightGrip", -1, 1],
      ["rearLeftGrip", 1, -1],
      ["rearRightGrip", -1, -1],
    ] as const) {
      const { at, out } = site("crate", name);
      assertTriple(at, [left * x, 11 * inch - 0.015, front * z], name);
      assertTriple(out, [0, -1, 0], `${name} looks down`);
    }
  });
});

test("weighs another crate by its ribbed walls", () =>
  readObjects(
    { published: AutoMovieArchetypeMoldedCrate.part(), like: AutoMovieArchetypeMoldedCrate.part({ width: 13 * 0.0254 }) },
    ({ weigh }) => {
      // The same size stated by its author comes near the weighed 1.45 kg.
      const { mass } = weigh("like");
      assert.ok(Math.abs(mass / weigh("published").mass - 1) <= 0.1, `${mass} kg`);
    },
  ));

test("changing the shorter crate side changes the wall thickness on both rails", () => {
  for (const [width, depth, x, z] of [[0.4, 0.6, 0.188, 0.235], [0.6, 0.5, 0.285, 0.185]] as const) {
    const sizes = { width, height: 0.35, depth, kg: 2.7 };
    const held = AutoMovieArchetypeMoldedCrate.part(sizes);
    const bare = AutoMovieArchetypeMoldedCrate.part({ ...sizes, handHolds: false });
    assertPartDualDetail({ held, bare });
    readObjects({ held, bare }, ({ site, sites, weigh }) => {
      assert.deepEqual(weigh("bare"), weigh("held"));
      assert.deepEqual(sites("bare").slice().sort(), ["inside", "mouth", "rest"]);
      for (const name of ["inside", "mouth", "rest"])
        assert.deepEqual(site("bare", name), site("held", name));
      for (const [name, left, front] of [
        ["frontLeftGrip", 1, 1], ["frontRightGrip", -1, 1],
        ["rearLeftGrip", 1, -1], ["rearRightGrip", -1, -1],
      ] as const) {
        const grip = site("held", name);
        assertTriple(grip.at, [left * x, 0.335, front * z], name);
        assertTriple(grip.along, [0, 0, 1], name + " rail");
        assertTriple(grip.out, [0, -1, 0], name + " palm");
      }
    });
  }
});

test("enforces specimen height and hand-hold clearance constraints", () => {
  assert.throws(
    () => readObjects({ bad: AutoMovieArchetypeMoldedCrate.part({ sizes: "specimen", width: 0.6, depth: 0.35, kg: 2.5 }) }, ({ weigh }) => weigh("bad")),
    /specimen has a height/,
  );
  assert.throws(
    () => readObjects({ bad: AutoMovieArchetypeMoldedCrate.part({ sizes: "specimen", width: 0.6, height: 0.06, depth: 0.35, kg: 2.5, handHolds: true }) }, ({ weigh }) => weigh("bad")),
    /hand holds open/,
  );
  assert.throws(
    () => readObjects({ bad: AutoMovieArchetypeMoldedCrate.part({ sizes: "specimen", width: 0.6, height: 0.4, depth: 0.25, kg: 2.5, handHolds: true }) }, ({ weigh }) => weigh("bad")),
    /Two hands fit/,
  );
});
