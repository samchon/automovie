import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../internal/body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../internal/canonical-body/canonical-bind/humanCanonicalJointsOf";
import { clearHumanThigh } from "../../internal/profile-loft/limb/clearHumanThigh";
import { HUMAN_TEST_PEOPLE } from "../../internal/test/people/HUMAN_TEST_PEOPLE";
import { closeHumanLegs } from "./closeHumanLegs";

const degrees = (out: number, down: number): number => Math.atan2(out, down) * 180 / Math.PI;

/** A leg of one girth from a hip 90 aside, whose knee and ankle lie 30 and 60 farther out. */
function close(girth: number): ReturnType<typeof closeHumanLegs> {
  return closeHumanLegs({
    glutealFurrowHeight: 800, midpatellaHeight: 500, calfHeight: 350,
    thighCircumference: girth, kneeCircumference: girth, calfCircumference: girth, ankleCircumference: girth,
  }, { hip: { height: 900, aside: 90 }, knee: { height: 500, aside: 120 }, ankle: { height: 100, aside: 150 } });
}

test("slender legs close until the ankle stands under the hip", (): void => {
  const { UpperLeg, Foot } = close(2 * Math.PI * 40);
  assert.ok(nclose(UpperLeg, 0, 1e-9) && nclose(Foot, 0, 1e-9), `${UpperLeg} and ${Foot}`);
});

test("legs that already lie against each other only close the gap that is left", (): void => {
  const girth: number = 2 * Math.PI * 200;
  const { UpperLeg, Foot } = close(girth);
  // The gap of the drawn skins closes first at the ankle, the farthest from the hip.
  const reach: number = Math.hypot(60, 800);
  const expected: number = Math.asin((60 - clearHumanThigh(girth)) / reach) * 180 / Math.PI;
  assert.ok(nclose(UpperLeg, expected, 1e-9), `${UpperLeg} instead of ${expected}`);
  assert.ok(nclose(Foot, -expected, 1e-9));
});

test("a foot stays level under a shank that leans otherwise than the thigh", (): void => {
  const { UpperLeg, Foot } = closeHumanLegs({
    glutealFurrowHeight: 800, midpatellaHeight: 500, calfHeight: 350,
    thighCircumference: 60, kneeCircumference: 60, calfCircumference: 60, ankleCircumference: 60,
  }, { hip: { height: 900, aside: 90 }, knee: { height: 500, aside: 90 }, ankle: { height: 100, aside: 150 } });
  const turn: number = degrees(60, 800);
  assert.ok(nclose(UpperLeg, 0 - turn, 1e-9));
  assert.ok(nclose(Foot, turn - degrees(60, 400), 1e-9));
});

test.each(["smallWoman", "averageWoman", "averageMan", "heavyMan"] as const)("%s stands no wider than bound and with legs that do not cross", (name): void => {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(params);
  const [hip, knee, ankle] = ["leftUpperLeg", "leftLowerLeg", "leftFoot"].map((joint) => ({ height: joints[joint]![1], aside: Math.abs(joints[joint]![0]) }));
  const { UpperLeg, Foot } = closeHumanLegs(humanBodyAnatomyResolve(params), { hip: hip!, knee: knee!, ankle: ankle! });
  const thigh: number = Math.hypot(knee!.aside - hip!.aside, hip!.height - knee!.height);
  const shank: number = Math.hypot(ankle!.aside - knee!.aside, knee!.height - ankle!.height);
  const apart: number = 2 * (hip!.aside + thigh * Math.sin(UpperLeg * Math.PI / 180) - shank * Math.sin(Foot * Math.PI / 180));
  const told: string = `bound ${2 * ankle!.aside}, hips ${2 * hip!.aside}, ankles ${apart}, thigh ${UpperLeg}, foot ${Foot}`;
  assert.ok(apart < 2 * ankle!.aside && apart > 2 * hip!.aside - 1e-6, told);
  // The mean of the published stance is 170 between the heels. Half as much again is far beyond a relaxed one.
  if (name !== "heavyMan") assert.ok(apart > 120 && apart < 220, told);
});
