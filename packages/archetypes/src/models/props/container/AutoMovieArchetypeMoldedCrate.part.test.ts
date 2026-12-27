import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeMoldedCrate as MoldedCrate } from "./AutoMovieArchetypeMoldedCrate";

test("lifts the published crate of 13 x 11 x 13 in and 3.2 lb under its rims", () => {
  const inch = 0.0254;
  assertObjectPart(MoldedCrate.part(), {
    kg: 3.2 * 0.45359237,
    size: [13 * inch, 11 * inch, 13 * inch],
  });
  readObjects({ crate: MoldedCrate.part() }, ({ site }) => {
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
    { published: MoldedCrate.part(), like: MoldedCrate.part({ width: 13 * 0.0254 }) },
    ({ weigh }) => {
      // The same size stated by its author comes near the weighed 1.45 kg.
      const { mass } = weigh("like");
      assert.ok(Math.abs(mass / weigh("published").mass - 1) <= 0.1, `${mass} kg`);
    },
  ));
