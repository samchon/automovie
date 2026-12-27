import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../internal/body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../internal/canonical-body/canonical-bind/humanCanonicalJointsOf";
import { clearHumanThigh } from "../../internal/profile-loft/limb/clearHumanThigh";
import { sliceHumanSkin } from "../../internal/profile-loft/limb/sliceHumanSkin";
import { HUMAN_TEST_PEOPLE } from "../../internal/test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../internal/test/skin-rig/drawHumanTestBody";
import { closeHumanLegs } from "./closeHumanLegs";

const degrees = (out: number, down: number): number => AutoMovieGeometryMath.atan2(out, down) * 180 / Math.PI;

/** A leg of one girth from a hip 90 aside, whose knee and ankle lie 30 and 60 farther out. */
function close(girth: number): ReturnType<typeof closeHumanLegs> {
  return closeHumanLegs({
    glutealFurrowHeight: 800, inseam: 700, midpatellaHeight: 500, calfHeight: 350,
    thighCircumference: girth, kneeCircumference: girth, calfCircumference: girth, ankleCircumference: girth,
  }, { hip: { height: 900, aside: 90 }, knee: { height: 500, aside: 120 }, ankle: { height: 100, aside: 150 } });
}

test("slender legs close until the ankle stands under the hip", (): void => {
  const { UpperLeg, Foot } = close(2 * Math.PI * 40);
  assert.ok(nclose(UpperLeg, 0, 1e-9) && nclose(Foot, 0, 1e-9), `${UpperLeg} and ${Foot}`);
});

test("legs that already lie against each other only close the gap that is left", (): void => {
  const girth: number = 2 * Math.PI * 95;
  const { UpperLeg, Foot } = close(girth);
  // The plane between the skins runs from the middle at the hip, so at the ankle it lies 8 times as far out as at the tape.
  const reach: number = AutoMovieGeometryMath.hypot(60, 800);
  const expected: number = AutoMovieGeometryMath.asin((60 - 8 * clearHumanThigh(girth)) / reach) * 180 / Math.PI;
  assert.ok(nclose(UpperLeg, expected, 1e-9), `${UpperLeg} instead of ${expected}`);
  assert.ok(nclose(Foot, -expected, 1e-9));
});

test("a foot stays level under a shank that leans otherwise than the thigh", (): void => {
  const { UpperLeg, Foot } = closeHumanLegs({
    glutealFurrowHeight: 800, inseam: 700, midpatellaHeight: 500, calfHeight: 350,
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
  const thigh: number = AutoMovieGeometryMath.hypot(knee!.aside - hip!.aside, hip!.height - knee!.height);
  const shank: number = AutoMovieGeometryMath.hypot(ankle!.aside - knee!.aside, knee!.height - ankle!.height);
  const apart: number = 2 * (hip!.aside + thigh * AutoMovieGeometryMath.sin(UpperLeg * Math.PI / 180) - shank * AutoMovieGeometryMath.sin(Foot * Math.PI / 180));
  const told: string = `bound ${2 * ankle!.aside}, hips ${2 * hip!.aside}, ankles ${apart}, thigh ${UpperLeg}, foot ${Foot}`;
  assert.ok(apart < 2 * ankle!.aside && apart > 2 * hip!.aside - 1e-6, told);
  // The mean of the published stance is 170 between the heels. Half as much again is far beyond a relaxed one.
  if (name !== "heavyMan") assert.ok(apart > 120 && apart < 220, told);
});

test.each(["averageWoman", "averageMan"] as const)("%s closes the thighs over the crotch as well as below it", (name): void => {
  const { body, joints, sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params);
  const [hip, knee, ankle] = ["leftUpperLeg", "leftLowerLeg", "leftFoot"].map((joint) => ({ height: joints[joint]![1], aside: joints[joint]![0] }));
  const lean: number = AutoMovieGeometryMath.atan2(knee!.aside - hip!.aside, hip!.height - knee!.height);
  const turn: number = lean - closeHumanLegs(body, { hip: hip!, knee: knee!, ankle: ankle! }).UpperLeg! * Math.PI / 180;
  const crotch: number = ankle!.height + body.inseam;
  // The floor of the trunk is an arch, so the inner side of the thighs is seen before and behind it up to some 40 over the crotch.
  const open: number[] = [-10, 0, 10, 20, 30, 40].map((way) => {
    const inner: number = Math.min(...sliceHumanSkin(crotch + way, [sketches.leg!.rows], []).map(([aside]) => aside!));
    return hip!.aside + (inner - hip!.aside) * AutoMovieGeometryMath.cos(turn) - (hip!.height - crotch - way) * AutoMovieGeometryMath.sin(turn);
  });
  // Skins that touch hide the light between them. Half a millimetre each is less than a line of the picture.
  assert.ok(open.every((way) => way > -0.5 && way < 0.5), `${open.map((way) => way.toFixed(2)).join(" ")}, turn ${turn * 180 / Math.PI}, hip ${hip!.height}, crotch ${crotch}, fold ${body.glutealFurrowHeight}`);
});
