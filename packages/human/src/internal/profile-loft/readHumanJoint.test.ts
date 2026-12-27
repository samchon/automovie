import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanJoint } from "./readHumanJoint";

test("a joint is read by its name, and a missing one is refused by it", (): void => {
  const leftHand: AutoMovieVector3Tuple = [600, 900, 20];
  assert.equal(readHumanJoint({ leftHand }, "leftHand"), leftHand);
  assert.throws(() => readHumanJoint({ leftHand }, "leftRingDistal"), /leftRingDistal/u);
});
