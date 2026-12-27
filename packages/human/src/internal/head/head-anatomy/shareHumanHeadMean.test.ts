import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBitragionBreadth } from "../head-landmarks/humanBitragionBreadth";
import { humanHeadNasionDepth } from "../head-landmarks/humanHeadNasionDepth";

test.each(["female", "male"] as const)("the mean %s head has the mean measures of its survey, and a longer and broader one more", (sex) => {
  // Weinberg et al. (2016), adult length, breadth, t-t and t-n in millimetres.
  const [long, wide, ears, depth] = sex === "female"
    ? [187.3, 145.8, 139, 118.9] as const
    : [198.3, 152.3, 147.9, 126.7] as const;
  for (const size of [1, 1.1]) {
    const length: number = size * long;
    const head = { length, cephalicIndex: 100 * size * wide / length };
    const breadth: number = humanBitragionBreadth(sex, head);
    assert.ok(nclose(breadth, size * ears, 1e-9), `${breadth}`);
    // At the height of the tragion the nasion closes a right triangle with half the breadth between the tragia.
    const chord: number = AutoMovieGeometryMath.hypot(humanHeadNasionDepth(sex, head, 0), breadth / 2);
    assert.ok(nclose(chord, size * depth, 1e-9), `${chord}`);
  }
});
