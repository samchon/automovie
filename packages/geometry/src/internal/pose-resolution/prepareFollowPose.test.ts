import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointFollow,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryQuaternion as Q } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { prepareClampJointToSkeleton } from "../joint-rom/prepareClampJointToSkeleton";
import { prepareScanJointRom } from "../joint-rom/prepareScanJointRom";
import { LEVEL_ARM_AXES } from "../test/pose/LEVEL_ARM_AXES";
import { LEVEL_ARM_FRAME } from "../test/pose/LEVEL_ARM_FRAME";
import { LEVEL_ARM_RANGE } from "../test/pose/LEVEL_ARM_RANGE";
import { jointFollowTurn } from "./jointFollowTurn";
import { prepareFollowPose as prepare } from "./prepareFollowPose";
import { prepareResolvePose } from "./prepareResolvePose";
import { settleJointFollows } from "./settleJointFollows";

const { twistPlacement: _, ...girdle } = LEVEL_ARM_AXES;
const AXES: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> = {
  leftShoulder: girdle, leftUpperArm: LEVEL_ARM_AXES, leftLowerArm: LEVEL_ARM_AXES,
};
const FRAMES: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>> = {
  leftShoulder: { flexion: { sign: -1, neutral: 0 } },
  leftUpperArm: LEVEL_ARM_FRAME,
  leftLowerArm: { flexion: { sign: -1, neutral: 0 } },
};
const RANGES: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointConstraint>> = {
  leftShoulder: { flexion: { min: -15, max: 30 }, abduction: { min: -30, max: 30 }, twist: null },
  leftUpperArm: LEVEL_ARM_RANGE,
  leftLowerArm: { flexion: { min: 0, max: 150 }, abduction: null, twist: { min: -90, max: 90 } },
};
const LAW: IAutoMovieJointFollow = {
  bone: "leftShoulder", axis: "abduction", of: "leftUpperArm", toward: "leftLowerArm",
  from: { x: 0, y: -1, z: 0 }, after: 30, share: 0.2, ease: 10,
};

/** The completion on an arm whose ranges are read by its own axes. */
function prepareFollowPose(
  skeleton: IAutoMovieSkeleton,
  axes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  frames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
): (pose: IAutoMoviePose) => IAutoMoviePose {
  return prepare(skeleton, axes, frames, AXES);
}

/** Turn about the forward axis Z. */
function roll(degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) };
}

/**
 * A left arm that hangs `raised` degrees from the plumb line at rest. Its joints
 * turn about Z to raise it, and `lean` tilts the shoulder's own frame. It states
 * its ranges, and that its first joint follows the raise.
 */
function rig(raised: number, lean: number = 0): IAutoMovieSkeleton {
  function bone(
    name: AutoMovieHumanoidBone,
    parent: AutoMovieHumanoidBone | null,
    translation: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion = roll(0),
  ): IAutoMovieSkeleton["bones"][number] {
    return {
      bone: name,
      parent,
      rest: { translation, rotation, scale: { x: 1, y: 1, z: 1 } },
      constraint: RANGES[name] ?? null,
    };
  }
  return {
    id: "rig",
    follows: [LAW],
    bones: [
      bone("upperChest", null, { x: 0, y: 1, z: 0 }),
      bone("leftShoulder", "upperChest", { x: 0, y: 0.1, z: 0 }, roll(lean)),
      bone("leftUpperArm", "leftShoulder", { x: 0.2, y: 0, z: 0 }, roll(raised - lean)),
      bone("leftLowerArm", "leftUpperArm", { x: 0, y: -0.3, z: 0 }),
    ],
  };
}

function joint(
  bone: AutoMovieHumanoidBone,
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
): IAutoMovieJointPose {
  return { bone, flexion, abduction, twist };
}
function pose(...joints: IAutoMovieJointPose[]): IAutoMoviePose {
  return { skeleton: "rig", root: null, joints };
}
function angle(
  { joints }: IAutoMoviePose,
  bone: AutoMovieHumanoidBone = "leftShoulder",
): number {
  return joints.find((entry): boolean => entry.bone === bone)!.abduction!;
}
function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} is not ${expected}`);
}

describe("prepareFollowPose", (): void => {
  test("turns the carrying joint by the share of the raise", (): void => {
    const follow = prepareFollowPose(rig(0));
    for (const raise of [60, 90, 150]) {
      const output: IAutoMoviePose = follow(pose(joint("leftUpperArm", 0, raise, 0)));
      const turn: number = jointFollowTurn(LAW, raise);
      near(angle(output), turn);
      near(angle(output, "leftUpperArm"), raise - turn);
    }
    near(jointFollowTurn(LAW, 90), 72 / 7);
  });

  test("keeps the place of the segment in the world, in a turned trunk too", (): void => {
    const skeleton: IAutoMovieSkeleton = rig(35, 20);
    const resolve = prepareResolvePose(skeleton);
    function read(input: IAutoMoviePose): IAutoMovieResolvedBone {
      return resolve(input).find(({ bone }): boolean => bone === "leftUpperArm")!;
    }
    const arm: IAutoMovieJointPose = joint("leftUpperArm", 40, 70, 30);
    const upright: IAutoMoviePose = prepareFollowPose(skeleton)(pose(arm));
    const input: IAutoMoviePose = pose(joint("upperChest", 25, 40, -30), arm);
    const output: IAutoMoviePose = prepareFollowPose(skeleton)(input);
    const before: IAutoMovieQuaternion = read(input).worldRotation;
    const after: IAutoMovieQuaternion = read(output).worldRotation;
    // A quaternion and its negative are the same turn.
    near(
      Math.abs(
        before.x * after.x + before.y * after.y + before.z * after.z + before.w * after.w,
      ),
      1,
    );
    assert.ok(read(output).worldPosition.y !== read(input).worldPosition.y);
    // The raise is read against the trunk, wherever the trunk stands.
    near(angle(output), angle(upright));
  });

  test("gives way to a pose that states the angle", (): void => {
    const input: IAutoMoviePose = pose(
      joint("leftShoulder", null, 0, null),
      joint("leftUpperArm", 0, 120, 0),
    );
    assert.equal(prepareFollowPose(rig(0))(input), input);
  });

  test("keeps the other angles of the carrying joint", (): void => {
    const output: IAutoMoviePose = prepareFollowPose(rig(0))(
      pose(joint("leftShoulder", 12, null, 5), joint("leftUpperArm", 0, 120, 0)),
    );
    const shoulder: IAutoMovieJointPose = output.joints.find(
      ({ bone }): boolean => bone === "leftShoulder",
    )!;
    assert.deepEqual([shoulder.flexion, shoulder.twist], [12, 5]);
    assert.ok(shoulder.abduction! > 0);
  });

  test("starts from the clinical angle at rest", (): void => {
    const frames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>> = {
      leftShoulder: { abduction: { sign: 1, neutral: 4 } },
      leftUpperArm: { abduction: { sign: 1, neutral: 90 } },
    };
    // A rig whose rest already holds the arm level.
    const output: IAutoMoviePose = prepareFollowPose(rig(90), undefined, frames)(pose());
    near(angle(output), 4 + jointFollowTurn(LAW, 90));
    near(angle(output, "leftUpperArm"), 90 - jointFollowTurn(LAW, 90));
  });

  test("turns a segment less about itself where its joint ends, and keeps its direction", (): void => {
    // An arm that points aside at rest.
    const level: IAutoMovieSkeleton = rig(0);
    const skeleton: IAutoMovieSkeleton = {
      ...level,
      bones: level.bones.map((entry) =>
        entry.bone === "leftLowerArm"
          ? { ...entry, rest: { ...entry.rest, translation: { x: 0.3, y: 0, z: 0 } } }
          : entry,
      ),
    };
    const frames = [AXES, FRAMES] as const;
    const resolve = prepareResolvePose(skeleton, ...frames);
    const clamp = prepareClampJointToSkeleton(skeleton, AXES);
    function read(input: IAutoMoviePose): {
      along: IAutoMovieVector3;
      turn: IAutoMovieQuaternion;
    } {
      const [a, b] = (["leftUpperArm", "leftLowerArm"] as const).map(
        (name): IAutoMovieResolvedBone =>
          resolve(input).find(({ bone }): boolean => bone === name)!,
      );
      return {
        along: V.subtract(b!.worldPosition, a!.worldPosition),
        turn: a!.worldRotation,
      };
    }
    // Raised to the front alone, an arm stands at the end of its turn. Turned back
    // it has room.
    const [end, free]: number[] = [0, -45].map((twist): number => {
      const input: IAutoMoviePose = pose(joint("leftUpperArm", 135, 0, twist));
      const output: IAutoMoviePose = prepareFollowPose(skeleton, ...frames)(input);
      const arm: IAutoMovieJointPose = output.joints[1]!;
      const held: IAutoMovieJointPose = clamp(arm);
      for (const axis of ["flexion", "abduction", "twist"] as const)
        near(held[axis]!, arm[axis]!);
      const [before, after] = [read(input), read(output)];
      assert.ok(V.distance(before.along, after.along) < 1e-6);
      return Q.angle(before.turn, after.turn);
    });
    assert.ok(end! > 0.01 && free! < 1e-6, `${end} ${free}`);
  });

  test("gives an arm with axes of its own no angles that the checks of a pose refuse", (): void => {
    // A body bound with its arm low states the same clinical axes in a turned frame.
    const low: IAutoMovieQuaternion = roll(-50);
    const { flexion, abduction, twist } = LEVEL_ARM_AXES;
    const axes: IAutoMovieJointAxes = {
      flexion: Q.rotateVector(low, flexion),
      abduction: Q.rotateVector(low, abduction),
      twist: Q.rotateVector(low, twist),
    };
    const level: IAutoMovieSkeleton = rig(0);
    const skeleton: IAutoMovieSkeleton = {
      ...level,
      bones: level.bones.map((entry) =>
        entry.bone === "leftUpperArm" ? { ...entry, axes } : entry,
      ),
    };
    const clamp = prepareClampJointToSkeleton(level, AXES);
    const follow = prepareFollowPose(skeleton, AXES, FRAMES);
    const scan = prepareScanJointRom(
      LEVEL_ARM_RANGE,
    );
    let followed: number = 0;
    for (const f of [-60, 0, 60, 120, 180])
      for (const a of [-30, 0, 60, 120, 180])
        for (const t of [-90, 0, 90]) {
          const output: IAutoMoviePose = follow(pose(clamp(joint("leftUpperArm", f, a, t))));
          if (output.joints.length > 1) ++followed;
          scan(
            output.joints.find(({ bone }): boolean => bone === "leftUpperArm")!,
            (part, actual, excess): void =>
              assert.fail(`${f} ${a} ${t}: ${part} ${actual} is ${excess} past`),
          );
        }
    assert.ok(followed > 30, `${followed}`);
  });

  test("leaves an arm at rest alone, whatever its rest rounds to", (): void => {
    for (let raised: number = 31; raised < 90; raised += 7)
      for (const lean of [0, 11, 23]) {
        const skeleton: IAutoMovieSkeleton = rig(raised, lean);
        const bound: IAutoMovieSkeleton = { ...skeleton, follows: settleJointFollows(skeleton) };
        for (const bend of [0, 20, 35]) {
          const input: IAutoMoviePose = pose(joint("upperChest", bend, -bend, bend));
          assert.equal(prepareFollowPose(bound)(input), input, `${raised} ${lean} ${bend}`);
        }
      }
  });

  test("leaves a pose alone where nothing follows", (): void => {
    const low: IAutoMoviePose = pose(joint("leftUpperArm", 0, 25, 0));
    assert.equal(prepareFollowPose(rig(0))(low), low);
    const high: IAutoMoviePose = pose(joint("leftUpperArm", 0, 120, 0));
    assert.equal(prepareFollowPose({ ...rig(0), follows: [] })(high), high);
    const { bones, follows }: IAutoMovieSkeleton = rig(0);
    assert.equal(prepareFollowPose({ id: "rig", bones })(high), high);
    assert.equal(prepareFollowPose({ id: "rig", bones: bones.slice(0, 3), follows })(high), high);
  });
});

describe("settleJointFollows", (): void => {
  test("starts no turn below the raise a skeleton was bound with", (): void => {
    const skeleton: IAutoMovieSkeleton = rig(50, 10);
    const settled: IAutoMovieJointFollow = settleJointFollows(skeleton)[0]!;
    near(settled.after, 50);
    const bound: IAutoMovieSkeleton = { ...skeleton, follows: [settled] };
    near(
      angle(prepareFollowPose(bound)(pose(joint("leftUpperArm", 0, 40, 0)))),
      jointFollowTurn(settled, 90),
    );
    near(settleJointFollows(rig(10))[0]!.after, LAW.after);
  });
});
