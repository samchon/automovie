import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_POSTURE_A } from "../../body-anatomy/posture/HUMAN_POSTURE_A";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanLegBones } from "../IHumanLegBones";
import { HUMAN_LEG_BONES_HARA_LATERAL_SLOPE } from "./HUMAN_LEG_BONES_HARA_LATERAL_SLOPE";
import { humanLegBonesOf } from "./humanLegBonesOf";

const TOLERANCE: number = 1e-9;
const PEOPLE: readonly (readonly [string, IHumanLegBones.IInput])[] = Object.entries(HUMAN_TEST_PEOPLE)
  .map(([name, { params }]) => {
    const { measures: { hipForward }, limbs: { feet, legs } } = humanBodyLawPrepareSources(params);
    const { hipAbduction } = HUMAN_POSTURE_A;
    return [name, { hipHeight: legs.left.hip, kneeHeight: legs.left.knee, ankleHeight: feet.left.ankle, hipForward, hipAbduction }] as const;
  });

describe.each(PEOPLE)("humanLegBonesOf of the %s", (_name, INPUT) => {
  const estimated: IHumanLegBones.IBones = humanLegBonesOf(INPUT);

  test("two limb proportions recover their measured long-bone ratios", (): void => {
    const cases: readonly IHumanLegBones.IInput[] = [
      { ...INPUT, hipHeight: 0.94 * INPUT.hipHeight, kneeHeight: 0.88 * INPUT.kneeHeight },
      { ...INPUT, hipHeight: 1.07 * INPUT.hipHeight, kneeHeight: 1.11 * INPUT.kneeHeight },
    ];
    for (const input of cases) {
      const bones: IHumanLegBones.IBones = humanLegBonesOf(input);
      assert.equal(bones.hip[1], input.hipHeight);
      assert.equal(bones.knee[1], input.kneeHeight);
      // Projecting two collinear segments onto the vertical preserves their ratio.
      const ratio: number = (input.hipHeight - input.kneeHeight) /
        (input.kneeHeight - input.ankleHeight);
      assert.ok(nclose(femur(bones) / tibia(bones), ratio, TOLERANCE));
    }
  });

  test("the height of the knee changes the split without changing the neutral hip-to-ankle length", (): void => {
    const { hipHeight } = INPUT;
    const observed: IHumanLegBones.IInput = {
      ...INPUT, kneeHeight: (hipHeight + INPUT.ankleHeight) / 2,
    };
    const a: IHumanLegBones.IBones = humanLegBonesOf(observed);
    const b: IHumanLegBones.IBones =
      humanLegBonesOf({ ...observed, kneeHeight: 1.05 * observed.kneeHeight });
    assert.equal(a.hip[1], hipHeight);
    assert.deepEqual([a.ankle[0], a.ankle[1]], [0, INPUT.ankleHeight]);
    assert.equal(b.knee[1], 1.05 * observed.kneeHeight);
    assert.deepEqual(a.hip, b.hip);
    assert.deepEqual(a.ankle, b.ankle);
    assert.ok(Math.abs(femur(a) - tibia(a)) <= TOLERANCE);
    assert.ok(femur(b) < femur(a) && tibia(b) > tibia(a));
    assert.ok(Math.abs(femur(b) + tibia(b) - femur(a) - tibia(a)) <= TOLERANCE);
    assert.throws(() => humanLegBonesOf({ ...observed, kneeHeight: hipHeight }));
  });

  test("stands every joint at its height over the ankles' midpoint", () => {
    assert.deepEqual([estimated.ankle[0], estimated.ankle[1]], [0, INPUT.ankleHeight]);
    assert.deepEqual([estimated.hip[1], estimated.knee[1]], [INPUT.hipHeight, INPUT.kneeHeight]);
  });

  test("another lean turns the same bones about the hip", () => {
    for (const hipAbduction of [0, 20]) {
      const turned: IHumanLegBones.IBones = humanLegBonesOf({ ...INPUT, hipAbduction });
      const { hip, ankle } = turned;
      assert.deepEqual(hip, estimated.hip);
      assert.ok(nclose(AutoMovieGeometryMath.atan2(ankle[2] - hip[2], hip[1] - ankle[1]) * 180 / Math.PI, hipAbduction, TOLERANCE));
      assert.ok(nclose(femur(turned), femur(estimated), TOLERANCE));
      assert.ok(nclose(tibia(turned), tibia(estimated), TOLERANCE));
    }
  });

  test("another place of the hip forward moves only the hip and the knee on the new chord", () => {
    const observed: IHumanLegBones.IBones = humanLegBonesOf({ ...INPUT, hipForward: 10 });
    assert.deepEqual(observed.hip, [10, estimated.hip[1], estimated.hip[2]]);
    assert.deepEqual(observed.ankle, estimated.ankle);
    const share: number = (observed.hip[1] - observed.knee[1]) / (observed.hip[1] - observed.ankle[1]);
    assert.ok(Math.abs(observed.knee[0] - 10 * (1 - share)) <= TOLERANCE);
  });

  test("a longer leg stands its hip further out by Hara's share of the length, whatever sets it", () => {
    const at = (hipHeight: number): number => humanLegBonesOf({ ...INPUT, hipHeight }).hip[2];
    const height: number = estimated.hip[1];
    assert.ok(nclose(at(height), estimated.hip[2], TOLERANCE));
    // The spines stand higher over the hip in a longer leg, so its length grows a little faster than the hip rises.
    const share: number = (at(1.1 * height) - at(height)) / (0.1 * height);
    assert.ok(share > HUMAN_LEG_BONES_HARA_LATERAL_SLOPE && share < 1.1 * HUMAN_LEG_BONES_HARA_LATERAL_SLOPE, `${share}`);
    const low: number = humanLegBonesOf({ ...INPUT, ankleHeight: INPUT.ankleHeight / 2 }).hip[2];
    assert.ok(nclose(low - estimated.hip[2], share * INPUT.ankleHeight / 2, TOLERANCE));
  });

  test("stands the leg out by one angle whatever its length", () => {
    const slopes: number[] = [0.9, 1, 1.1].map((share: number): number => {
      const { hip, ankle } = humanLegBonesOf({ ...INPUT, hipHeight: share * INPUT.hipHeight });
      return (ankle[2] - hip[2]) / (hip[1] - ankle[1]);
    });
    assert.ok(slopes.every((slope) => slope > 0 && nclose(slope, slopes[0]!, 1e-12)));
  });

  test("puts the knee on the straight hip-to-ankle line, the femur and tibia summing to it", () => {
    const { hip, ankle } = estimated;
    const whole: number = AutoMovieGeometryMath.hypot(hip[0] - ankle[0], hip[1] - ankle[1], hip[2] - ankle[2]);
    assert.ok(Math.abs(femur(estimated) + tibia(estimated) - whole) <= TOLERANCE);
  });

  test("refuses an ankle on the floor and joints that do not stand one above the other", () => {
    assert.throws(() => humanLegBonesOf({ ...INPUT, ankleHeight: 0 }));
    assert.throws(() => humanLegBonesOf({ ...INPUT, ankleHeight: estimated.knee[1] + 1 }));
  });
});

function femur({ hip, knee }: IHumanLegBones.IBones): number {
  return AutoMovieGeometryMath.hypot(hip[0] - knee[0], hip[1] - knee[1], hip[2] - knee[2]);
}

function tibia({ knee, ankle }: IHumanLegBones.IBones): number {
  return AutoMovieGeometryMath.hypot(knee[0] - ankle[0], knee[1] - ankle[1], knee[2] - ankle[2]);
}
