import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBitragionBreadth } from "../head-landmarks/humanBitragionBreadth";
import { humanHeadNasionDepth } from "../head-landmarks/humanHeadNasionDepth";
import { HUMAN_HEAD_ANATOMY_FACE } from "./HUMAN_HEAD_ANATOMY_FACE";

test.each(["female", "male"] as const)("the mean %s head has the mean measures of its survey, and a longer and broader one more", (sex) => {
  const mean = (measure: keyof typeof HUMAN_HEAD_ANATOMY_FACE): number =>
    HUMAN_HEAD_ANATOMY_FACE[measure].mean[sex === "female" ? 0 : 1];
  for (const size of [1, 1.1]) {
    const length: number = size * mean("headLength");
    const head = { length, cephalicIndex: 100 * size * mean("headBreadth") / length };
    const breadth: number = humanBitragionBreadth(sex, head);
    assert.ok(nclose(breadth, size * mean("bitragionBreadth"), 1e-9), `${breadth}`);
    // At the height of the tragion the nasion closes a right triangle with half the breadth between the tragia.
    const chord: number = Math.hypot(humanHeadNasionDepth(sex, head, 0), breadth / 2);
    assert.ok(nclose(chord, size * mean("tragionNasionDepth"), 1e-9), `${chord}`);
  }
});
