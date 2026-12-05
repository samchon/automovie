import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanJointCentres,
  IAutoMovieHumanSkeletonMath,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { continueHumanBoneAxis } from "../continueHumanBoneAxis";
import { humanSkeletonMathBoneAxes } from "./humanSkeletonMathBoneAxes";
import { humanSkeletonMathFromAxisAngle } from "./humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathMultiply } from "./humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "./humanSkeletonMathRotate";
import { humanSegmentFrameUnit } from "../segment-frame/humanSegmentFrameUnit";

const DOWN: AutoMovieVector3Tuple = [0, -1, 0];
const FORWARD: AutoMovieVector3Tuple = [1, 0, 0];
const UP: AutoMovieVector3Tuple = [0, 1, 0];
const EMPTY: Map<string, IAutoMovieHumanJointCentres.IJoint> = new Map();

describe("skeleton vectors and rotations", () => {
  test("computes spatial displacements and extends a bone past its endpoint", () => {
    const origin: AutoMovieVector3Tuple = [2, 3, 10];
    const endpoint: AutoMovieVector3Tuple = [5, -1, 10];
    assert.deepEqual(AutoMovieEngineSolidVector.sub(endpoint, origin), [3, -4, 0]);
    assert.deepEqual(AutoMovieEngineSolidVector.add(endpoint, origin), [7, 2, 20]);
    assert.deepEqual(AutoMovieEngineSolidVector.scale([3, -4, 2], -2), [-6, 8, -4]);
    near(humanSegmentFrameUnit([3, -4, 0]), [0.6, -0.8, 0]);
    assert.deepEqual(continueHumanBoneAxis(origin, endpoint, 10), [11, -9, 10]);
    assert.deepEqual(continueHumanBoneAxis(origin, endpoint, 0), endpoint);
  });

  test("interprets clinical angles in degrees and composes rotations in order", () => {
    const s: number = Math.sqrt(0.5);
    const aboutX: AutoMovieQuaternionTuple = [s, 0, 0, s];
    const aboutZ: AutoMovieQuaternionTuple = [0, 0, s, s];
    near(humanSkeletonMathFromAxisAngle(FORWARD, 90), aboutX);
    near(humanSkeletonMathFromAxisAngle(FORWARD, -90), [-s, 0, 0, s]);
    near(humanSkeletonMathMultiply(aboutZ, aboutX), [0.5, 0.5, 0.5, 0.5]);
    near(humanSkeletonMathMultiply(aboutX, aboutZ), [0.5, -0.5, 0.5, 0.5]);
    near(humanSkeletonMathRotate(aboutZ, [2, 3, 5]), [-3, 2, 5]);
  });
});

describe("clinical axis handedness", () => {
  test("turns the pelvis about the registered figure directions", () => {
    nearAxes(humanSkeletonMathBoneAxes("hips", UP, EMPTY), {
      flexion: [0, 0, -1],
      abduction: [-1, 0, 0],
      twist: [0, -1, 0],
    });
  });

  test("flexes the thigh forward and the shank backward on each side", () => {
    nearAxes(humanSkeletonMathBoneAxes("leftUpperLeg", DOWN, EMPTY), {
      flexion: [0, 0, 1],
      abduction: [-1, 0, 0],
      twist: [0, -1, 0],
    });
    nearAxes(humanSkeletonMathBoneAxes("rightLowerLeg", DOWN, EMPTY), {
      flexion: [0, 0, -1],
      abduction: [1, 0, 0],
      twist: [0, 1, 0],
    });
  });

  test("reflects foot inversion and directs the hallux away from the lesser toes", () => {
    nearAxes(humanSkeletonMathBoneAxes("leftFoot", FORWARD, EMPTY), {
      flexion: [0, 0, 1],
      abduction: [-1, 0, 0],
      twist: [0, -1, 0],
    });
    nearAxes(humanSkeletonMathBoneAxes("rightFoot", FORWARD, EMPTY), {
      flexion: [0, 0, 1],
      abduction: [1, 0, 0],
      twist: [0, 1, 0],
    });
    nearAxes(humanSkeletonMathBoneAxes("leftHalluxProximal", FORWARD, EMPTY), {
      flexion: [0, 0, -1],
      abduction: [0, 1, 0],
      twist: [1, 0, 0],
    });
    nearAxes(humanSkeletonMathBoneAxes("leftSecondToeProximal", FORWARD, EMPTY), {
      flexion: [0, 0, -1],
      abduction: [0, -1, 0],
      twist: [1, 0, 0],
    });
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
      landmarks.set(bone, {
        bone,
        parent: null,
        position,
        toward: DOWN,
        tip: null,
        radius: 1,
      });

    nearAxes(humanSkeletonMathBoneAxes("leftIndexProximal", DOWN, landmarks), {
      flexion: [0, 0, 1],
      abduction: [-1, 0, 0],
      twist: [0, -1, 0],
    });
    nearAxes(humanSkeletonMathBoneAxes("leftLittleProximal", DOWN, landmarks), {
      flexion: [0, 0, 1],
      abduction: [1, 0, 0],
      twist: [0, -1, 0],
    });
    nearAxes(humanSkeletonMathBoneAxes("leftThumbMetacarpal", DOWN, landmarks), {
      flexion: [1, 0, 0],
      abduction: [0, 0, 1],
      twist: [0, 1, 0],
    });
    near(humanSkeletonMathBoneAxes("leftThumbDistal", DOWN, landmarks).twist, DOWN);
  });
});

function nearAxes(
  actual: IAutoMovieHumanSkeletonMath.IAxes,
  expected: IAutoMovieHumanSkeletonMath.IAxes,
): void {
  near(actual.flexion, expected.flexion);
  near(actual.abduction, expected.abduction);
  near(actual.twist, expected.twist);
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [index, value] of expected.entries())
    assert(
      Math.abs(actual[index]! - value) <= 1e-12,
      `${actual} differs from ${expected}`,
    );
}
