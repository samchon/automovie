import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanArmBones } from "../IHumanArmBones";
import { HUMAN_ARM_BONES_RADIALE } from "./HUMAN_ARM_BONES_RADIALE";
import { HUMAN_ARM_BONES_STYLION_WRIST } from "./HUMAN_ARM_BONES_STYLION_WRIST";
import { humanArmBonesPlace } from "./humanArmBonesPlace";

const UPPER: AutoMovieVector3Tuple = [0, -0.8, 0.6];
const LOWER: AutoMovieVector3Tuple = [1, 0, 0];

describe.each(Object.entries(HUMAN_TEST_PEOPLE))("humanArmBonesPlace of the %s", (_name, { params }) => {
  const { limbs, shoulder: { shoulder, glenohumeral } } = humanBodyLawPrepareSources(params);
  const arms = { upper: limbs.arms.upper.left, lower: limbs.arms.lower.left };
  const projection: number = shoulder[1] - glenohumeral[1];
  const bones: IHumanArmBones.IBones =
    humanArmBonesPlace(glenohumeral, UPPER, LOWER, arms.upper, arms.lower, projection);

  test("a straightened arm has the lengths that were taken on it", (): void => {
    // From the acromion down to the joint, along the upper arm, and on past the elbow to radiale.
    const radiale: number = HUMAN_ARM_BONES_RADIALE * arms.upper;
    const upper: number = projection + distance(glenohumeral, bones.elbow) + radiale;
    assert.ok(nclose(upper, arms.upper, 1e-9));
    const lower: number = distance(bones.elbow, bones.wrist) - radiale - HUMAN_ARM_BONES_STYLION_WRIST;
    assert.ok(nclose(lower, arms.lower, 1e-9));
  });

  test("lays both bones in the given directions", (): void => {
    assert.deepEqual(bones.shoulder, glenohumeral);
    for (const [from, to, direction] of [
      [bones.shoulder, bones.elbow, UPPER], [bones.elbow, bones.wrist, LOWER],
    ] as const) for (const axis of [0, 1, 2] as const)
      assert.ok(nclose(to[axis] - from[axis], distance(from, to) * direction[axis], 1e-9));
  });

  test("refuses lengths of nothing and a joint that hangs lower than the arm is long", (): void => {
    assert.throws((): unknown => humanArmBonesPlace(glenohumeral, UPPER, LOWER, 0, arms.lower, 0));
    assert.throws((): unknown => humanArmBonesPlace(glenohumeral, UPPER, LOWER, arms.upper, -1, 0));
    assert.throws((): unknown => humanArmBonesPlace(glenohumeral, UPPER, LOWER, arms.upper, arms.lower, arms.upper));
  });
});

function distance(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return AutoMovieGeometryMath.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
