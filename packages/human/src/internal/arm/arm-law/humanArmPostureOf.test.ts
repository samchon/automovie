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

function near(actual: AutoMovieVector3Tuple, expected: AutoMovieVector3Tuple): void {
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= 1e-12, `${actual} vs ${expected}`));
}
