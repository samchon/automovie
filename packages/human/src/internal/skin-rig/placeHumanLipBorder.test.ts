import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLoftPart } from "../profile-loft/IHumanLoftPart";
import type { IHumanProfile } from "../profile-loft/IHumanProfile";
import { placeHumanLipBorder } from "./placeHumanLipBorder";

const HEAD: AutoMovieVector3Tuple = [0, 1500, 10];

/** A square sketch across the lips, `left` millimetres from the midline. */
function sketch(left: number, vermilion?: IHumanProfile["vermilion"]): IHumanProfile {
  return {
    plane: { type: "placed", origin: [left, -20, 100], side: [0, 0, -1], front: [0, 1, 0] },
    points: [[-10, 10], [-8, 6], [-8, -6], [6, -10]],
    ...(vermilion && { vermilion }),
  };
}

function lips(profiles: readonly IHumanProfile[]): IHumanLoftPart {
  return {
    path: [{ joint: "head" }], front: [0, 0, 1], symmetric: "along", detail: 1, profiles,
    ends: { end: [50, -20, 70] },
  };
}

test("the border follows the named points on both sides of the mouth", (): void => {
  const border = placeHumanLipBorder(
    lips([sketch(0, [0.5, 2]), sketch(10, [1, 1.5]), sketch(20, [1.5, 1.5]), sketch(40)]), { head: HEAD },
  )!;
  // Forward, up and right in millimetres, from the left corner to the right one.
  assert.deepEqual(border.upper, [
    [118, 1480, -20], [118, 1486, -10], [119, 1488, 0], [118, 1486, 10], [118, 1480, 20],
  ]);
  assert.deepEqual(border.lower, [
    [118, 1480, -20], [118, 1480, -10], [118, 1474, 0], [118, 1480, 10], [118, 1480, 20],
  ]);
  // Both lines meet in the corners.
  assert.deepEqual([border.upper[0], border.upper.at(-1)], [border.lower[0], border.lower.at(-1)]);
});

test("sketches that name no border give none", (): void => {
  assert.equal(placeHumanLipBorder(lips([sketch(0), sketch(10)]), { head: HEAD }), undefined);
});
