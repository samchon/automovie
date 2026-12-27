import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { humanShoulderJointOf } from "./humanShoulderJointOf";

/** Ways of the joint inside the acromion that published bones, skins and movements of adults give, square to the median, in millimetres. */
const INSIDE: readonly [least: number, most: number] = [11, 22];

describe.each(Object.entries(HUMAN_TEST_PEOPLE))("humanShoulderJointOf of the %s", (_name, { params }) => {
  const { measures, shoulder: { shoulder, glenohumeral } } = humanBodyLawPrepareSources(params);

  test("the depth of the shoulder moves the joint along and nothing else", (): void => {
    const joint = humanShoulderJointOf(shoulder, 1);
    const ahead = humanShoulderJointOf([shoulder[0] + 30, shoulder[1], shoulder[2]], 1);
    assert.ok(nclose(ahead[0], joint[0] + 30, 1e-11));
    assert.deepEqual(ahead.slice(1), joint.slice(1));
  });

  test("refuses a zero calibration", (): void => {
    assert.throws(() => humanShoulderJointOf(shoulder, 0), /Shoulder.*positive calibration/u);
  });

  test("the joint lies as far inside the acromion as on adults of its size, however the neck slopes", (): void => {
    const inside: number = (shoulder[2] - glenohumeral[2]) * HUMAN_MEASURE_TABLE[measures.sex].stature[0]! / measures.stature;
    assert.ok(INSIDE[0] <= inside && inside <= INSIDE[1], `${inside}`);
  });

  test("twice the size gives twice the place", (): void => {
    const [joint, large]: AutoMovieVector3Tuple[] = [
      humanShoulderJointOf(shoulder, 1), humanShoulderJointOf(shoulder.map((one) => 2 * one) as AutoMovieVector3Tuple, 2),
    ];
    for (const axis of [0, 1, 2] as const) assert.ok(nclose(large![axis], 2 * joint![axis], 1e-11));
  });
});
