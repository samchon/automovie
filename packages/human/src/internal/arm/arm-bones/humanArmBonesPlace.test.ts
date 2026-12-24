import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanArmBones } from "../IHumanArmBones";
import { humanArmBonesPlace } from "./humanArmBonesPlace";

const UPPER: AutoMovieVector3Tuple = [0, -0.8, 0.6];
const LOWER: AutoMovieVector3Tuple = [1, 0, 0];

describe.each(Object.entries(HUMAN_TEST_PEOPLE))("humanArmBonesPlace of the %s", (_name, { params }) => {
  const { limbs: { arms }, shoulder: { shoulder, glenohumeral } } = humanBodyLawPrepareSources(params);
  const projection: number = shoulder[1] - glenohumeral[1];
  const bones: IHumanArmBones.IBones =
    humanArmBonesPlace(glenohumeral, UPPER, LOWER, arms.upper, arms.lower, projection);

  test("a straightened arm has the lengths that were taken on it", (): void => {
    // From the acromion down to the joint, along the upper arm, and on past the elbow to radiale.
    const upper: number = projection + distance(glenohumeral, bones.elbow) + distance(bones.elbow, bones.radiale);
    assert.ok(nclose(upper, arms.upper, 1e-9));
    assert.ok(nclose(distance(bones.radiale, bones.stylion), arms.lower, 1e-9));
  });

  test("reports the distances between its own joints", (): void => {
    assert.ok(nclose(distance(glenohumeral, bones.elbow), bones.humerus, 1e-9));
    assert.ok(nclose(distance(bones.elbow, bones.wrist), bones.forearm, 1e-9));
  });

  test("stands the landmarks of the forearm in order on its line", (): void => {
    const along: number[] = [bones.elbow, bones.radiale, bones.stylion, bones.wrist].map((p): number => {
      for (const axis of [0, 1, 2] as const)
        assert.ok(nclose(p[axis] - bones.elbow[axis], distance(p, bones.elbow) * LOWER[axis], 1e-9));
      return distance(p, bones.elbow);
    });
    assert.deepEqual(along, [...along].sort((a, b): number => a - b));
  });

  test("refuses lengths of nothing and a joint that hangs lower than the arm is long", (): void => {
    assert.throws((): unknown => humanArmBonesPlace(glenohumeral, UPPER, LOWER, 0, arms.lower, 0));
    assert.throws((): unknown => humanArmBonesPlace(glenohumeral, UPPER, LOWER, arms.upper, -1, 0));
    assert.throws((): unknown => humanArmBonesPlace(glenohumeral, UPPER, LOWER, arms.upper, arms.lower, arms.upper));
  });
});

function distance(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
