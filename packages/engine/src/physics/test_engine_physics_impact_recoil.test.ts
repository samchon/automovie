import {
  AutoMovieEnginePhysics,
  AutoMovieEngineValidation,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/** Rounding of a clamped angle, degrees. */
const ROUNDING: number = 1e-9;

/** The identity rest transform. */
const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

/**
 * `impactRecoil` spreads a push down a bone chain, attenuated by `falloff` per
 * link, each joint yielding only within its range of motion; an axis the push
 * leaves untouched stays at rest (`null`), even where the range excludes 0, and
 * every result passes the ordinary pose validator.
 *
 * Scenarios:
 *
 * 1. A flexion push of 10 down `spine` and `chest`: falloff 0 moves only the
 *    spine, falloff 1 both; a falloff of Infinity, -0.1 or 1.1 is refused.
 * 2. Over a spine ranged flexion -30 to 40 and abduction ±15, a push of (200, 100,
 *    10) clamps the spine to (40, 15, 10) and the humanoid chest to its own 40
 *    and 25; a push of -200 clamps to -30; a bone the skeleton lacks is
 *    unclamped.
 * 3. A humanoid elbow's immobile abduction is forced to 0, and a hip's (120, 45)
 *    is pulled inside its swing cone.
 * 4. Over an elbow ranged flexion 10 to 145 and abduction 5 to 30 with no twist, a
 *    twist push leaves flexion and abduction at rest and forces the twist to 0;
 *    an explicit zero push rests too; (200, 1) clamps to (145, 5); a falloff of
 *    0 leaves the next link at rest, not at its minimum.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains chain falloff and joint range clipping, including authored rest on inactive axes and validation of the resulting pose.
 * @evidence contracts/development/testing.md#behavioral-verification Applies direct recoil pushes to small spine and elbow chains and to humanoid elbow and hip ranges, then validates their output poses.
 * @evidence contracts/development/testing.md#independent-expectations Authored bounds give the spine (40, 15, 10), the negative flexion limit -30, and an elbow pushed on two axes (145, 5). Falloff 0, falloff 1 and invalid values separate propagation decisions.
 */
export function test_engine_physics_impact_recoil(): void {
  // 1. The falloff.
  const chain: IAutoMovieSkeleton = {
    id: "falloff-rig",
    bones: [bone("spine", null), bone("chest", "spine")],
  };
  const stopped = AutoMovieEnginePhysics.prepareImpactRecoil(
    ["spine", "chest"],
    chain,
    0,
  )({ flexion: 10 });
  const kept = AutoMovieEnginePhysics.prepareImpactRecoil(
    ["spine", "chest"],
    chain,
    1,
  )({ flexion: 10 });
  TestValidator.equals(
    "the falloff",
    [
      stopped.joints[0]!.flexion,
      stopped.joints[1]!.flexion,
      kept.joints[0]!.flexion,
      kept.joints[1]!.flexion,
    ],
    [10, null, 10, 10],
  );
  for (const falloff of [Infinity, -0.1, 1.1])
    TestValidator.predicate(
      `falloff ${falloff}`,
      throwsError(() =>
        AutoMovieEnginePhysics.prepareImpactRecoil(
          ["spine", "chest"],
          chain,
          falloff,
        )({ flexion: 10 }),
      ),
    );

  // 2. Clamped to the range.
  const ranged: IAutoMovieSkeleton = {
    id: "recoil-rig",
    bones: [
      bone("spine", null, {
        flexion: { min: -30, max: 40 },
        abduction: { min: -15, max: 15 },
        twist: { min: -20, max: 20 },
      }),
      bone("chest", "spine"),
    ],
  };
  const pose = AutoMovieEnginePhysics.prepareImpactRecoil(
    ["spine", "chest"],
    ranged,
    0.6,
  )({ flexion: 200, abduction: 100, twist: 10 });
  const [spine, chest] = pose.joints;
  TestValidator.predicate(
    "clamped to the range",
    near(spine!.flexion, 40) &&
      near(spine!.abduction, 15) &&
      near(spine!.twist, 10) &&
      near(chest!.flexion, 40) &&
      near(chest!.abduction, 25) &&
      near(
        AutoMovieEnginePhysics.prepareImpactRecoil(
          ["spine"],
          ranged,
          1,
        )({ flexion: -200 }).joints[0]!.flexion,
        -30,
      ) &&
      near(
        AutoMovieEnginePhysics.prepareImpactRecoil(
          ["leftHand"],
          ranged,
          0.6,
        )({ abduction: 15 }).joints[0]!.abduction,
        15,
      ),
  );
  TestValidator.equals(
    "valid",
    AutoMovieEngineValidation.validatePoseResult(pose, ranged),
    {
      success: true,
    },
  );

  // 3. The humanoid elbow and hip.
  const elbowRig: IAutoMovieSkeleton = {
    id: "elbow-rig",
    bones: [bone("leftLowerArm", null)],
  };
  const elbow = AutoMovieEnginePhysics.prepareImpactRecoil(
    ["leftLowerArm"],
    elbowRig,
    1,
  )({ abduction: 8 });
  const hipRig: IAutoMovieSkeleton = {
    id: "hip-rig",
    bones: [bone("leftUpperLeg", null)],
  };
  const hip = AutoMovieEnginePhysics.prepareImpactRecoil(
    ["leftUpperLeg"],
    hipRig,
    1,
  )({ flexion: 120, abduction: 45 });
  TestValidator.predicate(
    "the elbow and the hip",
    near(elbow.joints[0]!.abduction, 0) &&
      hip.joints[0]!.flexion! < 120 &&
      hip.joints[0]!.abduction! < 45,
  );
  TestValidator.equals(
    "both valid",
    [
      AutoMovieEngineValidation.validatePoseResult(elbow, elbowRig),
      AutoMovieEngineValidation.validatePoseResult(hip, hipRig),
    ],
    [{ success: true }, { success: true }],
  );

  // 4. Axes at rest.
  const stiff: IAutoMovieSkeleton = {
    id: "stiff-rig",
    bones: [
      bone("leftLowerArm", null, {
        flexion: { min: 10, max: 145 },
        abduction: { min: 5, max: 30 },
        twist: null,
      }),
      bone("leftHand", "leftLowerArm", {
        flexion: { min: 10, max: 90 },
        abduction: null,
        twist: null,
      }),
    ],
  };
  const twisted = AutoMovieEnginePhysics.prepareImpactRecoil(
    ["leftLowerArm"],
    stiff,
    1,
  )({ twist: 8 });
  const zero = AutoMovieEnginePhysics.prepareImpactRecoil(
    ["leftLowerArm"],
    stiff,
    1,
  )({ flexion: 0 });
  const pushed = AutoMovieEnginePhysics.prepareImpactRecoil(
    ["leftLowerArm"],
    stiff,
    1,
  )({ flexion: 200, abduction: 1 });
  const downstream = AutoMovieEnginePhysics.prepareImpactRecoil(
    ["leftLowerArm", "leftHand"],
    stiff,
    0,
  )({ flexion: 50 });
  TestValidator.equals(
    "at rest",
    [
      twisted.joints[0]!.flexion,
      twisted.joints[0]!.abduction,
      zero.joints[0]!.flexion,
      downstream.joints[1]!.flexion,
    ],
    [null, null, null, null],
  );
  TestValidator.predicate(
    "the pushed axes",
    near(twisted.joints[0]!.twist, 0) &&
      near(pushed.joints[0]!.flexion, 145) &&
      near(pushed.joints[0]!.abduction, 5) &&
      near(downstream.joints[0]!.flexion, 50),
  );
  TestValidator.equals(
    "all valid",
    [twisted, zero, pushed, downstream].map((p) =>
      AutoMovieEngineValidation.validatePoseResult(p, stiff),
    ),
    [
      { success: true },
      { success: true },
      { success: true },
      { success: true },
    ],
  );
}

/** A bone at rest under a parent, with its own range or the humanoid one. */
function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["parent"],
  constraint: IAutoMovieBone["constraint"] = null,
): IAutoMovieBone {
  return { bone: name, parent, rest: REST, constraint };
}

/** Whether an angle is a number within rounding of another. */
function near(angle: number | null | undefined, expected: number): boolean {
  return (
    angle !== null &&
    angle !== undefined &&
    Math.abs(angle - expected) <= ROUNDING
  );
}
