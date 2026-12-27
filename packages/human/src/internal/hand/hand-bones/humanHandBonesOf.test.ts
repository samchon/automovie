import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanArmPostureOf } from "../../arm/arm-law/humanArmPostureOf";
import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import type { IHumanHandMeasures } from "../../body-anatomy/IHumanHandMeasures";
import { HUMAN_POSTURE_A } from "../../body-anatomy/posture/HUMAN_POSTURE_A";
import { placeHumanTestHand } from "../../test/hand/placeHumanTestHand";
import type { IHumanHandBones } from "../IHumanHandBones";
import { humanPalmLengthOf } from "../hand-proportions/humanPalmLengthOf";
import { humanHandBonesOf } from "./humanHandBonesOf";

const TOLERANCE: number = 1e-9;
const GIVEN: IHumanHandMeasures = { length: 190, palm: 108, breadth: 95, thumb: 60 };
const FINGERS: readonly IHumanHandBones.Finger[] = ["Index", "Middle", "Ring", "Little"];

describe("humanHandBonesOf", () => {
  test("each interphalangeal angle keeps its sign through the palm normal", () => {
    for (const side of [-1, 1]) {
      let previous: number | undefined;
      for (const bend of [89, 90, 91, 120]) for (const dip of [30, -5]) {
        const hand = humanHandBonesOf([0, 0, 0], GIVEN, "female", {
          along: [side, 0, 0], across: [0, 0, 1], palmar: [0, -1, 0],
        }, {
          ...HUMAN_POSTURE_A,
          fingers: {
            ...HUMAN_POSTURE_A.fingers,
            index: { spread: 0, flexion: 60, pip: bend - 60, dip },
          },
        });
        const [, pip, end, tip] = hand.fingers.Index.centres;
        assert.ok(pip && end && tip);
        const length = distance(end, tip);
        if (previous !== undefined) assert.ok(nclose(length, previous, TOLERANCE));
        previous = length;
        const x = side * (tip[0] - end[0]) / length;
        const y = -(tip[1] - end[1]) / length;
        const degrees = AutoMovieGeometryMath.atan2(y, x) * 180 / Math.PI;
        assert.ok(nclose(degrees, bend + dip, TOLERANCE));
        const cross = side * (end[0] - pip[0]) * y + (end[1] - pip[1]) * x;
        assert.equal(Math.sign(cross), Math.sign(dip));
      }
    }
  });

  test("straightening two differently proportioned hands recovers independent lengths", (): void => {
    const wrist: AutoMovieVector3Tuple = [4, -3, 2];
    const measures: readonly IHumanHandMeasures[] = [
      { length: 164, palm: 97, breadth: 90, thumb: 55 },
      { length: 218, palm: 115, breadth: 86, thumb: 69 },
    ];
    for (const given of measures) {
      const hand: IHumanHandBones.IOutput =
        placeHumanTestHand(wrist, given, "female");
      const [knuckle, pip, dip, tip] = hand.fingers.Middle.centres;
      assert.ok(knuckle && pip && dip && tip);
      const toKnuckle: number = HUMAN_ARM_BONES_STYLION_WRIST + distance(wrist, knuckle);
      const measured: number = toKnuckle + distance(knuckle, pip) +
        distance(pip, dip) + distance(dip, tip);
      assert.ok(nclose(measured, given.length, TOLERANCE));
    }
  });

  test("begins the fingers farther out by the share that the palm is longer, inside one hand length", (): void => {
    for (const sex of ["female", "male"] as const) {
      const usual: number = humanPalmLengthOf(GIVEN.length, sex);
      const at = (share: number): AutoMovieVector3Tuple[] => {
        const palm: number = HUMAN_ARM_BONES_STYLION_WRIST + share * (usual - HUMAN_ARM_BONES_STYLION_WRIST);
        return placeHumanTestHand([0, 0, 0], { ...GIVEN, palm }, sex).fingers.Middle.centres;
      };
      const reach = (centres: AutoMovieVector3Tuple[]): number => distance([0, 0, 0], centres[0]!);
      const finger = (centres: AutoMovieVector3Tuple[]): number =>
        [1, 2, 3].reduce((sum, k): number => sum + distance(centres[k - 1]!, centres[k]!), 0);
      const own: AutoMovieVector3Tuple[] = at(1);
      // De Leva 1996, Table 4: the wrist to the third knuckle and to the tip.
      const [knuckle, tip] = sex === "female" ? [78, 170.1] : [86.2, 187.9];
      assert.ok(Math.abs(reach(own) / (reach(own) + finger(own)) - knuckle / tip) <= TOLERANCE);
      for (const share of [0.94, 1.06]) {
        const other: AutoMovieVector3Tuple[] = at(share);
        assert.ok(Math.abs(reach(other) - share * reach(own)) <= TOLERANCE);
        assert.ok(Math.abs(reach(other) + finger(other) - reach(own) - finger(own)) <= TOLERANCE);
      }
    }
  });

  test("moves every centre with the wrist", () => {
    const at: IHumanHandBones.IOutput = placeHumanTestHand([0, 0, 0], GIVEN, "female");
    const moved: IHumanHandBones.IOutput = placeHumanTestHand([10, -20, 30], GIVEN, "female");
    const shift: AutoMovieVector3Tuple = [10, -20, 30];
    const shifted: (centres: AutoMovieVector3Tuple[]) => number[] = (centres: AutoMovieVector3Tuple[]): number[] =>
      centres.flatMap((p: AutoMovieVector3Tuple): number[] => add(p, shift));
    for (const name of FINGERS) near(moved.fingers[name].centres.flat(), shifted(at.fingers[name].centres));
    near(moved.thumb.centres.flat(), shifted(at.thumb.centres));
  });

  test("a longer thumb leaves the four other rays unchanged", (): void => {
    const before: IHumanHandBones.IOutput =
      placeHumanTestHand([4, 8, 6], GIVEN, "female");
    const after: IHumanHandBones.IOutput =
      placeHumanTestHand([4, 8, 6], { ...GIVEN, thumb: 64 }, "female");
    for (const name of FINGERS)
      assert.deepEqual(after.fingers[name].centres, before.fingers[name].centres);
    const [, mcp, ip, tip]: AutoMovieVector3Tuple[] = after.thumb.centres;
    assert.ok(mcp !== undefined && ip !== undefined && tip !== undefined);
    assert.ok(Math.abs(distance(mcp, ip) + distance(ip, tip) - 64) <= TOLERANCE);
    assert.throws(() => placeHumanTestHand([0, 0, 0], { ...GIVEN, thumb: 0 }, "female"));
  });

  test("a measured finger keeps its own length and leaves the others at the share of the middle one", (): void => {
    const length = (hand: IHumanHandBones.IOutput, name: IHumanHandBones.Finger): number => {
      const [knuckle, pip, dip, tip] = hand.fingers[name].centres;
      assert.ok(knuckle && pip && dip && tip);
      return distance(knuckle, pip) + distance(pip, dip) + distance(dip, tip);
    };
    const at = (given: Partial<IHumanHandMeasures>): IHumanHandBones.IOutput =>
      placeHumanTestHand([4, 8, 6], { ...GIVEN, ...given }, "female");
    const [usual, short, long] = [at({}), at({ ring: 60 }), at({ ring: 90 })];
    assert.ok(Math.abs(length(long, "Ring") / length(short, "Ring") - 1.5) <= TOLERANCE);
    for (const name of ["Index", "Middle", "Little"] as const)
      assert.deepEqual(long.fingers[name].centres, usual.fingers[name].centres);
  });

  test("splits the thumb's length between its proximal and distal phalanges", () => {
    const hand: IHumanHandBones.IOutput = placeHumanTestHand([0, 0, 0], GIVEN, "male");
    const [, mcp, ip, tip]: AutoMovieVector3Tuple[] = hand.thumb.centres;
    assert.ok(mcp !== undefined && ip !== undefined && tip !== undefined);
    assert.ok(Math.abs(distance(mcp, ip) + distance(ip, tip) - GIVEN.thumb) <= TOLERANCE);
  });

  test("spreads the knuckles with the breadth of the hand and not with its length", () => {
    const axis: AutoMovieVector3Tuple = humanArmPostureOf(HUMAN_POSTURE_A).hand.across;
    const spread = (given: Partial<IHumanHandMeasures>): number => {
      const { fingers } = placeHumanTestHand([0, 0, 0], { ...GIVEN, ...given }, "male");
      const across = (name: IHumanHandBones.Finger): number => {
        const p: AutoMovieVector3Tuple = fingers[name].centres[0]!;
        return p[0] * axis[0] + p[1] * axis[1] + p[2] * axis[2];
      };
      return Math.abs(across("Index") - across("Little"));
    };
    assert.ok(Math.abs(spread({ breadth: 95 }) / spread({ breadth: 75 }) - 95 / 75) <= 1e-9);
  });

  test("refuses a hand no longer than its palm and non-positive measures", () => {
    assert.throws(() => placeHumanTestHand([0, 0, 0], { ...GIVEN, length: 108 }, "male"));
    assert.throws(() => placeHumanTestHand([0, 0, 0], { ...GIVEN, palm: 1 }, "male"));
    assert.throws(() => placeHumanTestHand([0, 0, 0], { ...GIVEN, breadth: 0 }, "male"));
    assert.throws(() => placeHumanTestHand([0, 0, 0], { ...GIVEN, thumb: 0 }, "male"));
  });
});

function add(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function distance(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return AutoMovieGeometryMath.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - expected[k]!) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
