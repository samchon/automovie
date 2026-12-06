import type { AutoMovieVector3Tuple, IAutoMovieHumanJointCentres, IAutoMovieHumanSkeletonMath } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkeletonMathBoneAxes } from "./humanSkeletonMathBoneAxes";

const near = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): boolean =>
  a.every((x: number, k: number): boolean => Math.abs(x - b[k]!) <= 1e-15);
const cross = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
// The mirror across the median plane z = 0, and -M a for an axial vector a.
const mirror = (v: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [v[0], v[1], -v[2]];
const axial = (v: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [-v[0], -v[1], v[2]];

// A left hand at rest: palm facing medially (-Z), fingers down, index forward of little.
function hand(side: "left" | "right"): Map<string, IAutoMovieHumanJointCentres.IJoint> {
  const at = (bone: string, p: AutoMovieVector3Tuple): [string, IAutoMovieHumanJointCentres.IJoint] => {
    const position: AutoMovieVector3Tuple = side === "left" ? p : mirror(p);
    return [`${side}${bone}`, { bone: `${side}${bone}`, parent: null, position, toward: position, tip: null, radius: 1 }];
  };
  return new Map([
    at("Hand", [0, 0, 20]),
    at("IndexProximal", [3, -9, 20]),
    at("MiddleProximal", [1, -10, 20]),
    at("LittleProximal", [-3, -9, 20]),
  ]);
}

const D: AutoMovieVector3Tuple = [0.48, -0.6, 0.64];
const BONES: string[] = [
  "Eye",
  "Scapula",
  "Shoulder",
  "UpperArm",
  "LowerArm",
  "UpperLeg",
  "LowerLeg",
  "Foot",
  "Subtalar",
  "Midfoot",
  "Toe1",
  "Hallux1",
  "Hand",
  "IndexProximal",
  "LittleProximal",
  "ThumbMetacarpal",
  "ThumbProximal",
];

describe("humanSkeletonMathBoneAxes", () => {
  test("flexes the midline column forward and bends it to the right", () => {
    const axes: IAutoMovieHumanSkeletonMath.IAxes = humanSkeletonMathBoneAxes("spine", [0, 1, 0], new Map());
    // A small turn about the flexion axis moves the rest direction by flexion x d.
    assert.ok(near(cross(axes.flexion, [0, 1, 0]), [1, 0, 0]));
    assert.ok(near(cross(axes.abduction, [0, 1, 0]), [0, 0, -1]));
    assert.ok(near(axes.twist, [0, -1, 0]));
  });

  test("keeps the three axes of a limb bone orthonormal", () => {
    for (const bone of ["leftUpperArm", "leftLowerLeg", "leftIndexProximal"]) {
      const axes: IAutoMovieHumanSkeletonMath.IAxes = humanSkeletonMathBoneAxes(bone, D, hand("left"));
      const dot = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      assert.ok(Math.abs(dot(axes.flexion, axes.abduction)) <= 1e-15, bone);
      assert.ok(Math.abs(dot(axes.flexion, axes.twist)) <= 1e-15, bone);
      assert.ok(Math.abs(dot(axes.abduction, axes.twist)) <= 1e-15, bone);
    }
  });

  test("gives the right side the left's axes reflected as axial vectors", () => {
    for (const bone of BONES) {
      const left: IAutoMovieHumanSkeletonMath.IAxes = humanSkeletonMathBoneAxes(`left${bone}`, D, hand("left"));
      const right: IAutoMovieHumanSkeletonMath.IAxes = humanSkeletonMathBoneAxes(`right${bone}`, mirror(D), hand("right"));
      for (const key of ["flexion", "abduction", "twist"] as const)
        assert.ok(near(right[key], axial(left[key])), `${bone} ${key}`);
    }
  });

  test("bends a finger toward the palm and a ring or little finger toward the ulna", () => {
    const index: IAutoMovieHumanSkeletonMath.IAxes = humanSkeletonMathBoneAxes("leftIndexProximal", [0, -1, 0], hand("left"));
    const little: IAutoMovieHumanSkeletonMath.IAxes = humanSkeletonMathBoneAxes("leftLittleProximal", [0, -1, 0], hand("left"));
    // The left palm faces -Z here; its radial side is +X.
    assert.ok(near(cross(index.flexion, [0, -1, 0]), [0, 0, -1]));
    assert.ok(near(cross(index.abduction, [0, -1, 0]), [1, 0, 0]));
    assert.ok(near(cross(little.abduction, [0, -1, 0]), [-1, 0, 0]));
  });
});

const DOWN: AutoMovieVector3Tuple = [0, -1, 0];
const FORWARD: AutoMovieVector3Tuple = [1, 0, 0];
const UP: AutoMovieVector3Tuple = [0, 1, 0];
const EMPTY: Map<string, IAutoMovieHumanJointCentres.IJoint> = new Map();

function nearAxes(actual: IAutoMovieHumanSkeletonMath.IAxes, expected: IAutoMovieHumanSkeletonMath.IAxes): void {
  for (const axis of ["flexion", "abduction", "twist"] as const)
    assert.ok(
      actual[axis].every((x: number, k: number): boolean => Math.abs(x - expected[axis][k]!) <= 1e-12),
      `${axis} ${actual[axis]} differs from ${expected[axis]}`,
    );
}

describe("humanSkeletonMathBoneAxes clinical handedness", () => {
  test("turns the pelvis about the registered figure directions", () => {
    nearAxes(humanSkeletonMathBoneAxes("hips", UP, EMPTY), { flexion: [0, 0, -1], abduction: [-1, 0, 0], twist: [0, -1, 0] });
  });

  test("flexes the thigh forward and the shank backward on each side", () => {
    nearAxes(humanSkeletonMathBoneAxes("leftUpperLeg", DOWN, EMPTY), { flexion: [0, 0, 1], abduction: [-1, 0, 0], twist: [0, -1, 0] });
    nearAxes(humanSkeletonMathBoneAxes("rightLowerLeg", DOWN, EMPTY), { flexion: [0, 0, -1], abduction: [1, 0, 0], twist: [0, 1, 0] });
  });

  test("reflects foot inversion and directs the hallux away from the lesser toes", () => {
    nearAxes(humanSkeletonMathBoneAxes("leftFoot", FORWARD, EMPTY), { flexion: [0, 0, 1], abduction: [-1, 0, 0], twist: [0, -1, 0] });
    nearAxes(humanSkeletonMathBoneAxes("rightFoot", FORWARD, EMPTY), { flexion: [0, 0, 1], abduction: [1, 0, 0], twist: [0, 1, 0] });
    nearAxes(humanSkeletonMathBoneAxes("leftHalluxProximal", FORWARD, EMPTY), { flexion: [0, 0, -1], abduction: [0, 1, 0], twist: [1, 0, 0] });
    nearAxes(humanSkeletonMathBoneAxes("leftSecondToeProximal", FORWARD, EMPTY), { flexion: [0, 0, -1], abduction: [0, -1, 0], twist: [1, 0, 0] });
  });

  test("uses the palm landmarks and reverses basal thumb twist", () => {
    const landmarks: Map<string, IAutoMovieHumanJointCentres.IJoint> = new Map();
    const points: readonly [string, AutoMovieVector3Tuple][] = [
      ["leftHand", [0, 0, 0]],
      ["leftMiddleProximal", [0, -2, 0]],
      ["leftIndexProximal", [0, -2, 1]],
      ["leftLittleProximal", [0, -2, -1]],
    ];
    for (const [bone, position] of points)
      landmarks.set(bone, { bone, parent: null, position, toward: DOWN, tip: null, radius: 1 });
    nearAxes(humanSkeletonMathBoneAxes("leftIndexProximal", DOWN, landmarks), { flexion: [0, 0, 1], abduction: [-1, 0, 0], twist: [0, -1, 0] });
    nearAxes(humanSkeletonMathBoneAxes("leftLittleProximal", DOWN, landmarks), { flexion: [0, 0, 1], abduction: [1, 0, 0], twist: [0, -1, 0] });
    nearAxes(humanSkeletonMathBoneAxes("leftThumbMetacarpal", DOWN, landmarks), { flexion: [1, 0, 0], abduction: [0, 0, 1], twist: [0, 1, 0] });
    const thumb: AutoMovieVector3Tuple = humanSkeletonMathBoneAxes("leftThumbDistal", DOWN, landmarks).twist;
    assert.ok(thumb.every((x: number, k: number): boolean => Math.abs(x - DOWN[k]!) <= 1e-12));
  });
});
