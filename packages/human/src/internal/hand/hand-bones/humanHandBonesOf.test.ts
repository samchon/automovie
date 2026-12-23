import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandBones,
  IAutoMovieHumanHandFrame,
  IAutoMovieHumanHandMeasures,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { humanHandBonesOf } from "./humanHandBonesOf";

const TOLERANCE: number = 1e-9;
const GIVEN: IAutoMovieHumanHandMeasures = { length: 190, palm: 108, breadth: 95, thumb: 60 };
const FINGERS: readonly IAutoMovieHumanHandBones.Finger[] = ["Index", "Middle", "Ring", "Little"];

describe("humanHandBonesOf", () => {
  test("straightening two differently proportioned hands recovers independent palm and finger lengths", (): void => {
    const wrist: AutoMovieVector3Tuple = [4, -3, 2];
    const measures: readonly IAutoMovieHumanHandMeasures[] = [
      { length: 164, palm: 97, breadth: 90, thumb: 55 },
      { length: 218, palm: 115, breadth: 86, thumb: 69 },
    ];
    for (const given of measures) {
      const hand: IAutoMovieHumanHandBones.IOutput =
        humanHandBonesOf(wrist, given, "female", 1, []);
      const [knuckle, pip, dip, tip] = hand.fingers.Middle.centres;
      assert.ok(knuckle && pip && dip && tip);
      const toKnuckle: number = HUMAN_ARM_BONES_STYLION_WRIST + distance(wrist, knuckle);
      const measured: number = toKnuckle + distance(knuckle, pip) +
        distance(pip, dip) + distance(dip, tip);
      assert.ok(nclose(measured, given.length, TOLERANCE));
      assert.ok(nclose(toKnuckle + distance(knuckle, hand.crease), given.palm, TOLERANCE));
    }
  });

  test("builds an orthonormal hand frame", () => {
    const frame: IAutoMovieHumanHandFrame = humanHandBonesOf([0, 0, 0], GIVEN, "male", 1, []).frame;
    for (const v of [frame.along, frame.across, frame.palmar]) assert.ok(Math.abs(Math.hypot(...v) - 1) <= TOLERANCE);
    assert.ok(Math.abs(dot(frame.along, frame.across)) <= TOLERANCE);
    assert.ok(Math.abs(dot(frame.along, frame.palmar)) <= TOLERANCE);
    assert.ok(Math.abs(dot(frame.across, frame.palmar)) <= TOLERANCE);
  });

  test("moves every centre with the wrist", () => {
    const at: IAutoMovieHumanHandBones.IOutput = humanHandBonesOf([0, 0, 0], GIVEN, "female", 1, []);
    const moved: IAutoMovieHumanHandBones.IOutput = humanHandBonesOf([10, -20, 30], GIVEN, "female", 1, []);
    const shift: AutoMovieVector3Tuple = [10, -20, 30];
    const shifted: (centres: AutoMovieVector3Tuple[]) => number[] = (centres: AutoMovieVector3Tuple[]): number[] =>
      centres.flatMap((p: AutoMovieVector3Tuple): number[] => add(p, shift));
    for (const name of FINGERS) near(moved.fingers[name].centres.flat(), shifted(at.fingers[name].centres));
    near(moved.thumb.centres.flat(), shifted(at.thumb.centres));
    near(moved.crease, add(at.crease, shift));
  });

  test("a longer thumb leaves the wrist, palm frame and four other rays unchanged", (): void => {
    const before: IAutoMovieHumanHandBones.IOutput =
      humanHandBonesOf([4, 8, 6], GIVEN, "female", 1, []);
    const after: IAutoMovieHumanHandBones.IOutput =
      humanHandBonesOf([4, 8, 6], { ...GIVEN, thumb: 64 }, "female", 1, []);
    assert.deepEqual(after.frame, before.frame);
    for (const name of FINGERS)
      assert.deepEqual(after.fingers[name].centres, before.fingers[name].centres);
    const [, mcp, ip, tip]: AutoMovieVector3Tuple[] = after.thumb.centres;
    assert.ok(mcp !== undefined && ip !== undefined && tip !== undefined);
    assert.ok(Math.abs(distance(mcp, ip) + distance(ip, tip) - 64) <= TOLERANCE);
    assert.throws(() => humanHandBonesOf([0, 0, 0], { ...GIVEN, thumb: 0 }, "female", 1, []));
  });

  test("a measured finger keeps its own length and leaves the others at the share of the middle one", (): void => {
    const length = (hand: IAutoMovieHumanHandBones.IOutput, name: IAutoMovieHumanHandBones.Finger): number => {
      const [knuckle, pip, dip, tip] = hand.fingers[name].centres;
      assert.ok(knuckle && pip && dip && tip);
      return distance(knuckle, pip) + distance(pip, dip) + distance(dip, tip);
    };
    const at = (given: Partial<IAutoMovieHumanHandMeasures>): IAutoMovieHumanHandBones.IOutput =>
      humanHandBonesOf([4, 8, 6], { ...GIVEN, ...given }, "female", 1, []);
    const [usual, short, long] = [at({}), at({ ring: 60 }), at({ ring: 90 })];
    assert.ok(Math.abs(length(long, "Ring") / length(short, "Ring") - 1.5) <= TOLERANCE);
    for (const name of ["Index", "Middle", "Little"] as const)
      assert.deepEqual(long.fingers[name].centres, usual.fingers[name].centres);
  });

  test("splits the thumb's length between its proximal and distal phalanges", () => {
    const hand: IAutoMovieHumanHandBones.IOutput = humanHandBonesOf([0, 0, 0], GIVEN, "male", 1, []);
    const [, mcp, ip, tip]: AutoMovieVector3Tuple[] = hand.thumb.centres;
    assert.ok(mcp !== undefined && ip !== undefined && tip !== undefined);
    assert.ok(Math.abs(distance(mcp, ip) + distance(ip, tip) - GIVEN.thumb) <= TOLERANCE);
  });

  test("reports packed location proxies only when the hand is narrower than its PIP breadths", () => {
    const wide: IAutoMovieLoftContract.IDiagnostic[] = [];
    humanHandBonesOf([0, 0, 0], GIVEN, "male", 1, wide);
    assert.equal(wide.length, 0);
    const narrow: IAutoMovieLoftContract.IDiagnostic[] = [];
    humanHandBonesOf([0, 0, 0], { ...GIVEN, breadth: 30 }, "male", 1, narrow);
    assert.equal(narrow.length, 1);
    assert.equal(narrow[0]?.producer, "definition.hand");
  });

  test("refuses a hand no longer than its palm and non-positive measures", () => {
    assert.throws(() => humanHandBonesOf([0, 0, 0], { ...GIVEN, length: 108 }, "male", 1, []));
    assert.throws(() => humanHandBonesOf([0, 0, 0], { ...GIVEN, palm: 1 }, "male", 1, []));
    assert.throws(() => humanHandBonesOf([0, 0, 0], { ...GIVEN, breadth: 0 }, "male", 1, []));
    assert.throws(() => humanHandBonesOf([0, 0, 0], { ...GIVEN, thumb: 0 }, "male", 1, []));
    assert.throws(() => humanHandBonesOf([0, 0, 0], GIVEN, "male", 0, []));
  });
});

function add(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function distance(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? Number.NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
