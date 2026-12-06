import type { AutoMovieVector3Tuple, IAutoMovieHumanCalibrationBone, IAutoMovieHumanHandBones, IAutoMovieHumanSkeletonLaw } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkeletonLawComplete } from "./humanSkeletonLawComplete";

const S: number = 1700;
const HEAD: IAutoMovieHumanSkeletonLaw.IInputs["head"] = {
  skeleton: { neckBase: [0, 1400, 0], occiput: [10, 1500, 0], crown: [0, 1700, 0], neckRadius: 50 },
  eyes: [
    { side: "left", centre: [80, 1560, 30], radius: 12 },
    { side: "right", centre: [80, 1560, -30], radius: 12 },
  ],
};

describe("humanSkeletonLawComplete", () => {
  test("inserts the head's bones after the chest and keeps the body's records", () => {
    const body: IAutoMovieHumanSkeletonLaw.IOutput = trunk(true);
    const out: IAutoMovieHumanSkeletonLaw.IOutput = humanSkeletonLawComplete(body, HEAD, S);
    assert.deepEqual(
      out.bones.map((b: IAutoMovieHumanCalibrationBone): string => b.bone),
      ["hips", "spine", "chest", "neck", "atlas", "head", "jaw", "leftEye", "rightEye", "leftShoulder"],
    );
    for (const bone of body.bones) assert.ok(out.bones.includes(bone), bone.bone);
    assert.strictEqual(out.hands, body.hands);
  });

  test("places the neck, atlas and head on the neck base, occiput and crown", () => {
    const bones: Map<string, IAutoMovieHumanCalibrationBone> = byBone(humanSkeletonLawComplete(trunk(true), HEAD, S));
    // The atlas sits 0.85 of the way from the neck base to the occiput.
    const atlas: AutoMovieVector3Tuple = [8.5, 1485, 0];
    near(get(bones, "neck").position, [0, 1400, 0]);
    near(get(bones, "neck").toward, atlas);
    near(get(bones, "atlas").position, atlas);
    near(get(bones, "atlas").toward, [10, 1500, 0]);
    assert.deepEqual(get(bones, "head").tip, [0, 1700, 0]);
    assert.equal(get(bones, "neck").parent, "chest");
  });

  test("seats the jaw and eyes at their stature fractions from the occiput and eye centres", () => {
    const bones: Map<string, IAutoMovieHumanCalibrationBone> = byBone(humanSkeletonLawComplete(trunk(true), HEAD, S));
    // The joint 0.006 S ahead of and 0.008 S above the occiput; the chin 0.068 S under the eyes' midpoint.
    near(get(bones, "jaw").position, [10 + 10.2, 1500 + 13.6, 0]);
    near(get(bones, "jaw").tip ?? [], [80, 1560 - 115.6, 0]);
    // Each gaze runs 0.03 S forward from its eye.
    near(get(bones, "leftEye").toward, [80 + 51, 1560, 30]);
    near(get(bones, "rightEye").position, [80, 1560, -30]);
  });

  test("refuses a body without its chest", () => {
    assert.throws(() => humanSkeletonLawComplete(trunk(false), HEAD, S), /requires the actual body chest bone/);
  });
});

function trunk(chest: boolean): IAutoMovieHumanSkeletonLaw.IOutput {
  const bone = (name: string, parent: string | null, y: number): IAutoMovieHumanCalibrationBone => ({
    bone: name,
    parent,
    position: [0, y, 0],
    toward: [0, y + 100, 0],
    tip: null,
  });
  return {
    bones: [
      bone("hips", null, 900),
      bone("spine", "hips", 1000),
      ...(chest ? [bone("chest", "spine", 1200)] : []),
      bone("leftShoulder", chest ? "chest" : "spine", 1350),
    ],
    hands: { left: hand(), right: hand() },
  };
}

function hand(): IAutoMovieHumanHandBones.IOutput {
  const digit: IAutoMovieHumanHandBones.IDigit = { centres: [[0, 0, 0]], dorsal: [0, 1, 0] };
  return {
    frame: { along: [1, 0, 0], across: [0, 0, 1], palmar: [0, -1, 0] },
    radialCenter: 0,
    fingers: { Index: digit, Middle: digit, Ring: digit, Little: digit },
    thumb: digit,
    knuckle: [0, 0, 0],
    crease: [0, 0, 0],
  };
}

function byBone(out: IAutoMovieHumanSkeletonLaw.IOutput): Map<string, IAutoMovieHumanCalibrationBone> {
  return new Map(out.bones.map((b: IAutoMovieHumanCalibrationBone): [string, IAutoMovieHumanCalibrationBone] => [b.bone, b]));
}

function get<T>(map: ReadonlyMap<string, T>, key: string): T {
  const value: T | undefined = map.get(key);
  assert.ok(value !== undefined, key);
  return value;
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? NaN)) <= 1e-9, `${actual} vs ${expected}`),
  );
}
