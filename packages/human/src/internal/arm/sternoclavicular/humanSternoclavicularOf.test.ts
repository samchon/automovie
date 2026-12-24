import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { humanSternoclavicularOf } from "./humanSternoclavicularOf";

test.each(Object.entries(HUMAN_TEST_PEOPLE))("the clavicle of the %s starts at the notch, between the median plane and the shoulder", (_name, { params }): void => {
  const { measures, shoulder: { glenohumeral } } = humanBodyLawPrepareSources(params);
  const [forward, height, lateral]: AutoMovieVector3Tuple = humanSternoclavicularOf(measures, glenohumeral);
  assert.equal(height, measures.suprasternaleHeight);
  assert.ok(forward > glenohumeral[0], "ahead of the shoulder joint");
  assert.ok(0 < lateral && lateral < glenohumeral[2] / 2, "beside the breastbone");

  // Its offsets grow with the breadth of the shoulders.
  const wide: AutoMovieVector3Tuple =
    humanSternoclavicularOf(measures, [glenohumeral[0], glenohumeral[1], 1.5 * glenohumeral[2]]);
  assert.ok(nclose(wide[0] - glenohumeral[0], 1.5 * (forward - glenohumeral[0]), 1e-9));
  assert.ok(nclose(wide[2], 1.5 * lateral, 1e-9));
  assert.equal(wide[1], height);
});
