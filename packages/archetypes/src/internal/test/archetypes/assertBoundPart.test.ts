import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { MEASURE } from "../../authored-measures/MEASURE";
import type { IStandingBodies } from "../../part-templates/IStandingBodies";
import { PART_FRAMES } from "../../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../../part-templates/declareStandingBodies";
import type { IWorkedPart } from "./IWorkedPart";
import { assertBoundPart } from "./assertBoundPart";

/** Two blocks of 1 kg that stand `size` to either side, with a grip that looks up. */
function dumbbell(
  size: IStandingBodies.Measure,
  { turn = PART_FRAMES.IDENTITY, spread = 1 }: {
    readonly turn?: IStandingBodies.Turn;
    readonly spread?: number;
  } = {},
): IAutoMoviePartAssembly {
  const block = (side: 1 | -1): IStandingBodies.Solid => ({
    material: "steel",
    color: "#444444",
    weight: { type: "measured", kg: 1 },
    shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
    at: [MEASURE.times(side * spread, size), 0.05, 0],
  });
  return declareStandingBodies({
    base: "weights",
    bodies: {
      weights: {
        solids: { left: block(1), right: block(-1) },
        sites: { grip: { at: [0, 0.1, 0], turn, surface: { type: "point" } } },
      },
    },
  });
}

/** A cube of 1 kg has 1/6 of 0.1² about each axis, and 0.3² for its distance. */
const WORKED: IWorkedPart = {
  mass: 2,
  center: [0, 0.05, 0],
  inertia: { xx: 0.01 / 3, yy: 0.18 + 0.01 / 3, zz: 0.18 + 0.01 / 3, xy: 0, xz: 0, yz: 0 },
  sites: { grip: { at: [0, 0.1, 0], out: [0, 1, 0] } },
};

test("accepts equal forms that meet the values worked out by hand", () =>
  assertBoundPart("m", 0.3, (size) => dumbbell(size), WORKED));

test("rejects a site that is turned under its old name", () => {
  const turn = PART_FRAMES.Y_TO_POS_Z;
  assert.throws(
    () => assertBoundPart("m", 0.3, (size) =>
      dumbbell(size, typeof size === "number" ? {} : { turn }), WORKED),
    /of the named size/,
  );
  // Both forms are wrong alike, so only the value worked out by hand tells it.
  assert.throws(
    () => assertBoundPart("m", 0.3, (size) => dumbbell(size, { turn }), WORKED),
    /literal: grip out y is .* and not 1/,
  );
});

test("rejects a wrong inertia of equal mass and center", () => {
  assert.throws(
    () => assertBoundPart("m", 0.3, (size) =>
      dumbbell(size, typeof size === "number" ? {} : { spread: 1.01 }), WORKED),
    /of the named size/,
  );
  assert.throws(
    () => assertBoundPart("m", 0.3, (size) => dumbbell(size, { spread: 1.01 }), WORKED),
    /literal: inertia yy is .* and not 0\.18/,
  );
});
