import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_POSTURE_A } from "../../body-anatomy/posture/HUMAN_POSTURE_A";
import { humanArmPostureOf } from "./humanArmPostureOf";

test("a hung arm points down, its thumb forward and its palm to the trunk", (): void => {
  const { upper, hand } = humanArmPostureOf({ shoulderAbduction: 0, elbowFlexion: 0 });
  near(upper, [0, -1, 0]);
  near(hand.along, [0, -1, 0]);
  near(hand.across, [1, 0, 0]);
  near(hand.palmar, [0, 0, -1]);
});

test("a level arm turns its palm down, and a square elbow its forearm forward with the thumb up", (): void => {
  near(humanArmPostureOf({ shoulderAbduction: 90, elbowFlexion: 0 }).hand.palmar, [0, -1, 0]);
  const bent: ReturnType<typeof humanArmPostureOf> = humanArmPostureOf({ shoulderAbduction: 0, elbowFlexion: 90 });
  near(bent.hand.along, [1, 0, 0]);
  near(bent.hand.across, [0, 1, 0]);
  near(bent.hand.palmar, [0, 0, -1]);
});

test("the A-pose halves both angles", (): void => {
  const { upper, hand } = humanArmPostureOf(HUMAN_POSTURE_A);
  near(upper, [0, -Math.SQRT1_2, Math.SQRT1_2]);
  near(hand.along, [Math.SQRT1_2, -0.5, 0.5]);
  near(hand.across, [Math.SQRT1_2, 0.5, -0.5]);
  near(hand.palmar, [0, -Math.SQRT1_2, -Math.SQRT1_2]);
});

test("matches direct trigonometry and cross(across, along) across all postures", (): void => {
  for (const shoulderAbduction of [0, 17, 45, 73, 90, 135]) {
    for (const elbowFlexion of [0, 23, 45, 90, 127]) {
      const { upper, hand } = humanArmPostureOf({ shoulderAbduction, elbowFlexion });
      const raised: number = shoulderAbduction * Math.PI / 180;
      const bent: number = elbowFlexion * Math.PI / 180;
      const expectedUpper: AutoMovieVector3Tuple = [
        0,
        -AutoMovieGeometryMath.cos(raised),
        AutoMovieGeometryMath.sin(raised),
      ];
      const cos: number = AutoMovieGeometryMath.cos(bent);
      const sin: number = AutoMovieGeometryMath.sin(bent);
      const expectedAlong: AutoMovieVector3Tuple = [sin, cos * expectedUpper[1], cos * expectedUpper[2]];
      const expectedAcross: AutoMovieVector3Tuple = [cos, -sin * expectedUpper[1], -sin * expectedUpper[2]];
      near(upper, expectedUpper);
      near(hand.along, expectedAlong);
      near(hand.across, expectedAcross);
      near(hand.palmar, AutoMovieGeometrySolidVector.cross(expectedAcross, expectedAlong));
    }
  }
});

function near(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= 1e-12, `${actual} vs ${expected}`));
}
