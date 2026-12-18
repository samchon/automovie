import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHumanLegBones } from "@automovie/interface";

import { HUMAN_LEG_BONES_FORWARD } from "./HUMAN_LEG_BONES_FORWARD";
import { humanLegBonesOf } from "./humanLegBonesOf";

const TOLERANCE: number = 1e-9;
const INPUT: IAutoMovieHumanLegBones.IInput = {
  stature: 1700,
  scale: 1,
  ankleHeight: 70,
};

describe("humanLegBonesOf", () => {
  test("two limb proportions at one stature recover their measured long-bone ratios", (): void => {
    const cases: readonly IAutoMovieHumanLegBones.IInput[] = [
      { ...INPUT, hipHeight: 825, kneeHeight: 430, stanceBreadth: 170 },
      { ...INPUT, hipHeight: 944, kneeHeight: 539, stanceBreadth: 116 },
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
    const observed: IAutoMovieHumanLegBones.IInput = {
      ...INPUT, hipHeight: 910, kneeHeight: 490, stanceBreadth: 200,
    };
    const a: IAutoMovieHumanLegBones.IBones = humanLegBonesOf(observed);
    const b: IAutoMovieHumanLegBones.IBones =
      humanLegBonesOf({ ...observed, kneeHeight: 520 });
    assert.equal(a.hip[1], 910);
    assert.deepEqual(a.ankle, [0, 70, 100]);
    assert.equal(b.knee[1], 520);
    assert.deepEqual(a.hip, b.hip);
    assert.deepEqual(a.ankle, b.ankle);
    assert.ok(Math.abs(a.femur - a.tibia) <= TOLERANCE);
    assert.ok(b.femur < a.femur && b.tibia > a.tibia);
    assert.ok(Math.abs(b.femur + b.tibia - a.femur - a.tibia) <= TOLERANCE);
    assert.throws(() => humanLegBonesOf({ ...observed, kneeHeight: 910 }));
    assert.throws(() => humanLegBonesOf({ ...observed, stanceBreadth: Infinity }));
    assert.throws(() => humanLegBonesOf({ ...observed, hipForward: NaN }));
  });

  test("sets the hip and knee heights from stature, the hip's forward place too, and the ankle at its own height", () => {
    // ANSUR II shares: hip 0.518 and knee 0.2865 of stature.
    const bones: IAutoMovieHumanLegBones.IBones = humanLegBonesOf(INPUT);
    assert.ok(Math.abs(bones.hip[1] - 880.6) <= TOLERANCE);
    assert.ok(Math.abs(bones.knee[1] - 487.05) <= TOLERANCE);
    assert.equal(bones.ankle[1], 70);
    assert.equal(bones.hip[0], HUMAN_LEG_BONES_FORWARD * 1700);
    assert.equal(bones.ankle[0], 0);
    const taller: IAutoMovieHumanLegBones.IBones = humanLegBonesOf({ ...INPUT, stature: 1870 });
    assert.ok(nclose(taller.hip[0] / bones.hip[0], 1.1, 1e-12));
  });

  test("an observed hip place replaces only the forward estimate, the knee on the new chord", () => {
    const estimated: IAutoMovieHumanLegBones.IBones = humanLegBonesOf(INPUT);
    const observed: IAutoMovieHumanLegBones.IBones = humanLegBonesOf({ ...INPUT, hipForward: 10 });
    assert.deepEqual(observed.hip, [10, estimated.hip[1], estimated.hip[2]]);
    assert.deepEqual(observed.ankle, estimated.ankle);
    const share: number = (observed.hip[1] - observed.knee[1]) / (observed.hip[1] - observed.ankle[1]);
    assert.ok(Math.abs(observed.knee[0] - 10 * (1 - share)) <= TOLERANCE);
  });

  test("places the hip laterally by Hara's regression on the spine-to-malleolus length", () => {
    // LL = (880.6 + 9 - 70) / (1 - 0.078); Y = 8 + 0.086 LL.
    const length: number = (880.6 + 9 - 70) / 0.922;
    const bones: IAutoMovieHumanLegBones.IBones = humanLegBonesOf(INPUT);
    assert.ok(Math.abs(bones.hip[2] - (8 + 0.086 * length)) <= TOLERANCE);
  });

  test("stands the leg out by one angle whatever its length", () => {
    const slopes: number[] = [1500, 1700, 1900].map((stature: number): number => {
      const { hip, ankle } = humanLegBonesOf({ ...INPUT, stature });
      return (ankle[2] - hip[2]) / (hip[1] - ankle[1]);
    });
    assert.ok(slopes.every((slope) => slope > 0 && nclose(slope, slopes[0]!, 1e-12)));
  });

  test("puts the knee on the straight hip-to-ankle line, the femur and tibia summing to it", () => {
    const bones: IAutoMovieHumanLegBones.IBones = humanLegBonesOf(INPUT);
    const whole: number = Math.hypot(
      bones.hip[0] - bones.ankle[0],
      bones.hip[1] - bones.ankle[1],
      bones.hip[2] - bones.ankle[2],
    );
    assert.ok(Math.abs(bones.femur + bones.tibia - whole) <= TOLERANCE);
  });

  test("refuses non-positive inputs and joints that do not stand one above the other", () => {
    assert.throws(() => humanLegBonesOf({ ...INPUT, stature: 0 }));
    assert.throws(() => humanLegBonesOf({ ...INPUT, scale: -1 }));
    assert.throws(() => humanLegBonesOf({ ...INPUT, ankleHeight: 0 }));
    // An ankle above the knee (0.2865 x 1700 = 487.05 mm).
    assert.throws(() => humanLegBonesOf({ ...INPUT, ankleHeight: 500 }));
  });
});
