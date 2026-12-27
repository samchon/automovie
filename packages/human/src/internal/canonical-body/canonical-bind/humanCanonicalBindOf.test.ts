import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type {
  AutoMovieBodySide,
  AutoMovieVector3Tuple,
  IAutoMovieHumanParameters,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieHumanCanonicalBind } from "../../../skeleton/rig/AutoMovieHumanCanonicalBind";
import type { IAutoMovieHumanCalibrationBone } from "../../../typings/IAutoMovieHumanCalibrationBone";
import { HUMAN_ARM_BONES_RADIALE } from "../../arm/arm-bones/HUMAN_ARM_BONES_RADIALE";
import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import type { IHumanBodySources } from "../../body-anatomy/IHumanBodySources";
import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { humanCanonicalBindOf } from "./humanCanonicalBindOf";

type Bones = ReadonlyMap<string, IAutoMovieHumanCalibrationBone>;

const SIDES: readonly AutoMovieBodySide[] = ["left", "right"];

/** One nanometre, in millimetres. */
const TOLERANCE: number = 1e-6;

describe.each(Object.entries(HUMAN_TEST_PEOPLE))("humanCanonicalBindOf of the %s", (_name, { params }) => {
  const { bones: list, heels }: AutoMovieHumanCanonicalBind.IOutput = humanCanonicalBindOf(params);
  const bones: Bones = named(list);
  const { measures, limbs, shoulder, stature }: IHumanBodySources.IOriginal = humanBodyLawPrepareSources(params);
  const even: boolean = JSON.stringify(limbs.feet.left) === JSON.stringify(limbs.feet.right);

  test("lists the bones parent first under one root", () => {
    const seen: Set<string> = new Set();
    for (const { bone, parent } of list) {
      assert.ok(parent === null || seen.has(parent), `${bone} before ${parent}`);
      assert.ok(!seen.has(bone), `${bone} twice`);
      seen.add(bone);
    }
    assert.equal(list.filter(({ parent }): boolean => parent === null).length, 1);
  });

  test("has the bones that every person has, each one of a side with its fellow", () => {
    const usual: string[] = humanCanonicalBindOf(HUMAN_TEST_PEOPLE.averageMan.params).bones.map(({ bone }): string => bone);
    assert.deepEqual([...bones.keys()], usual);
    for (const bone of usual) if (bone.startsWith("left")) assert.ok(bones.has(bone.replace("left", "right")), bone);
  });

  test("gives each bone of an arm and a hand the length that was taken on its own side", () => {
    for (const side of SIDES) {
      const hand = limbs.arms[side];
      const [upper, lower]: number[] = [limbs.arms.upper[side], limbs.arms.lower[side]];
      // Radiale lies on the forearm a little past the elbow, and the acromion above the joint.
      const past: number = HUMAN_ARM_BONES_RADIALE * upper!;
      const drop: number = shoulder.shoulder[1] - bones.get(`${side}UpperArm`)!.position[1];
      near(drop + length(bones, `${side}UpperArm`) + past, upper!, `${side} upper arm`);
      near(length(bones, `${side}LowerArm`), past + lower! + HUMAN_ARM_BONES_STYLION_WRIST, `${side} forearm`);
      const middle: number = ["Hand", "MiddleProximal", "MiddleIntermediate", "MiddleDistal"]
        .reduce((sum, bone): number => sum + length(bones, side + bone), HUMAN_ARM_BONES_STYLION_WRIST);
      near(middle, hand.length, `${side} hand`);
      near(length(bones, `${side}ThumbProximal`) + length(bones, `${side}ThumbDistal`), hand.thumb, `${side} thumb`);
    }
  });

  test("stands the crown at the stature and each ankle at its own height", () => {
    near(bones.get("head")!.tip![1], stature, "crown");
    for (const side of SIDES) near(bones.get(`${side}Foot`)!.position[1], limbs.feet[side].ankle, `${side} ankle`);
    near(bones.get("leftShoulder")!.position[1], measures.suprasternaleHeight, "notch");
  });

  test("mirrors the sides of a person whose sides were given alike", () => {
    if (!even) {
      // Each side of the others keeps its own length.
      assert.ok(length(bones, "rightHand") > length(bones, "leftHand"));
      assert.ok(length(bones, "rightFoot") > length(bones, "leftFoot"));
      return;
    }
    for (const [name, { position, toward }] of bones) {
      if (!name.startsWith("left")) continue;
      const other: IAutoMovieHumanCalibrationBone = bones.get(name.replace("left", "right"))!;
      for (const [a, b] of [[position, other.position], [toward, other.toward]] as const)
        [a[0] - b[0], a[1] - b[1], a[2] + b[2]].forEach((off): void => near(off, 0, name));
    }
  });

  test("stands each heel plane's point on the floor on its own side", () => {
    assert.deepEqual([heels.left[1], heels.right[1]], [0, 0]);
    assert.ok(heels.left[2] > 0 && heels.right[2] < 0);
    if (even) near(heels.left[2], -heels.right[2], "heels");
  });

  test("lengthens every bone when all measures of the person grow", () => {
    const large: Bones = named(humanCanonicalBindOf(grow(params, 1.1)).bones);
    // The globe of an eye has one size in all people.
    for (const name of bones.keys())
      if (!name.endsWith("Eye")) assert.ok(length(large, name) > length(bones, name), name);
  });
});

function named(list: readonly IAutoMovieHumanCalibrationBone[]): Bones {
  return new Map(list.map((bone): [string, IAutoMovieHumanCalibrationBone] => [bone.bone, bone]));
}

function length(bones: Bones, name: string): number {
  const { position: a, toward: b }: { position: AutoMovieVector3Tuple; toward: AutoMovieVector3Tuple } = bones.get(name)!;
  return AutoMovieGeometryMath.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(nclose(actual, expected, TOLERANCE), `${label}: ${actual} vs ${expected}`);
}

/** The same person with every length `by` times as long. Shares and angles stay. */
function grow(params: IAutoMovieHumanParameters, by: number): IAutoMovieHumanParameters {
  return JSON.parse(JSON.stringify(params), (name: string, value: unknown): unknown =>
    typeof value === "number" && !/Percentage|Angle|Index/u.test(name) ? by * value : value) as IAutoMovieHumanParameters;
}
