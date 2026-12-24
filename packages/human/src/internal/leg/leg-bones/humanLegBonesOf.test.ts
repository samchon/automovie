import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHumanLegBones } from "@automovie/interface";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_LEG_BONES_HARA_LATERAL_SLOPE } from "./HUMAN_LEG_BONES_HARA_LATERAL_SLOPE";
import { humanLegBonesOf } from "./humanLegBonesOf";

const TOLERANCE: number = 1e-9;
const PEOPLE: readonly (readonly [string, IAutoMovieHumanLegBones.IInput])[] = Object.entries(HUMAN_TEST_PEOPLE)
  .map(([name, { params }]) => {
    const { stature, limbs: { feet } } = humanBodyLawPrepareSources(params);
    return [name, { stature, ankleHeight: feet.left.ankle }] as const;
  });

describe.each(PEOPLE)("humanLegBonesOf of the %s", (_name, INPUT) => {
  const estimated: IAutoMovieHumanLegBones.IBones = humanLegBonesOf(INPUT);

  test("two limb proportions at one stature recover their measured long-bone ratios", (): void => {
    const cases: readonly IAutoMovieHumanLegBones.IInput[] = [
      { ...INPUT, hipHeight: 0.485 * INPUT.stature, kneeHeight: 0.253 * INPUT.stature, stanceBreadth: 0.1 * INPUT.stature },
      { ...INPUT, hipHeight: 0.555 * INPUT.stature, kneeHeight: 0.317 * INPUT.stature, stanceBreadth: 0.068 * INPUT.stature },
    ];
    for (const input of cases) {
      const bones: IAutoMovieHumanLegBones.IBones = humanLegBonesOf(input);
      assert.equal(bones.hip[1], input.hipHeight);
      assert.equal(bones.knee[1], input.kneeHeight);
      assert.equal(2 * bones.ankle[2], input.stanceBreadth);
      // Projecting two collinear segments onto the vertical preserves their ratio.
      const ratio: number = (input.hipHeight! - input.kneeHeight!) /
        (input.kneeHeight! - input.ankleHeight);
      assert.ok(nclose(bones.femur / bones.tibia, ratio, 16 * Number.EPSILON));
    }
  });

  test("observations change the split without changing the neutral hip-to-ankle length", (): void => {
    const [hipHeight, stanceBreadth]: [number, number] = [0.53 * INPUT.stature, 0.12 * INPUT.stature];
    const observed: IAutoMovieHumanLegBones.IInput = {
      ...INPUT, hipHeight, kneeHeight: (hipHeight + INPUT.ankleHeight) / 2, stanceBreadth,
    };
    const a: IAutoMovieHumanLegBones.IBones = humanLegBonesOf(observed);
    const b: IAutoMovieHumanLegBones.IBones =
      humanLegBonesOf({ ...observed, kneeHeight: 1.05 * observed.kneeHeight! });
    assert.equal(a.hip[1], hipHeight);
    assert.deepEqual(a.ankle, [0, INPUT.ankleHeight, stanceBreadth / 2]);
    assert.equal(b.knee[1], 1.05 * observed.kneeHeight!);
    assert.deepEqual(a.hip, b.hip);
    assert.deepEqual(a.ankle, b.ankle);
    assert.ok(Math.abs(a.femur - a.tibia) <= TOLERANCE);
    assert.ok(b.femur < a.femur && b.tibia > a.tibia);
    assert.ok(Math.abs(b.femur + b.tibia - a.femur - a.tibia) <= TOLERANCE);
    assert.throws(() => humanLegBonesOf({ ...observed, kneeHeight: hipHeight }));
    assert.throws(() => humanLegBonesOf({ ...observed, stanceBreadth: 0 }));
  });

  test("sets the heights of the hip and the knee and the hip's forward place in proportion to the stature", () => {
    assert.equal(estimated.ankle[1], INPUT.ankleHeight);
    assert.equal(estimated.ankle[0], 0);
    const taller: IAutoMovieHumanLegBones.IBones = humanLegBonesOf({ ...INPUT, stature: 1.1 * INPUT.stature });
    assert.ok(nclose(taller.hip[0] / estimated.hip[0], 1.1, 1e-12));
    assert.ok(nclose(taller.hip[1] / estimated.hip[1], 1.1, 1e-12));
    assert.ok(nclose(taller.knee[1] / estimated.knee[1], 1.1, 1e-12));
    assert.equal(taller.ankle[1], estimated.ankle[1]);
  });

  test("an observed hip place replaces only the forward estimate, the knee on the new chord", () => {
    const observed: IAutoMovieHumanLegBones.IBones = humanLegBonesOf({ ...INPUT, hipForward: 10 });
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
    const slopes: number[] = [0.9, 1, 1.1].map((share) => share * INPUT.stature).map((stature: number): number => {
      const { hip, ankle } = humanLegBonesOf({ ...INPUT, stature });
      return (ankle[2] - hip[2]) / (hip[1] - ankle[1]);
    });
    assert.ok(slopes.every((slope) => slope > 0 && nclose(slope, slopes[0]!, 1e-12)));
  });

  test("puts the knee on the straight hip-to-ankle line, the femur and tibia summing to it", () => {
    const { hip, ankle, femur, tibia } = estimated;
    const whole: number = Math.hypot(hip[0] - ankle[0], hip[1] - ankle[1], hip[2] - ankle[2]);
    assert.ok(Math.abs(femur + tibia - whole) <= TOLERANCE);
  });

  test("refuses non-positive inputs and joints that do not stand one above the other", () => {
    assert.throws(() => humanLegBonesOf({ ...INPUT, stature: 0 }));
    assert.throws(() => humanLegBonesOf({ ...INPUT, ankleHeight: 0 }));
    assert.throws(() => humanLegBonesOf({ ...INPUT, ankleHeight: estimated.knee[1] + 1 }));
  });
});
