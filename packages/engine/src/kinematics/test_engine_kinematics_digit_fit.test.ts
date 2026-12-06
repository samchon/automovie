import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineKinematicsChains,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSkeletonPose,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IHumanFixture } from "../../../../tooling/test-runner/src/support/engine/fixtures/IHumanFixture";
import { humanFixture } from "../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * Digit kinematics on the humanoid hand: `prepareFitDigitToTarget` puts a point of the
 * distal phalanx on a world point with the digit's own joints, and
 * `AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact` closes a chain
 * proximal first until a phalanx touches a collider or its range stops it.
 *
 * Fixture: the average adult's left index finger (proximal, intermediate,
 * distal), read with the humanoid axes and rest frames; the effector is the
 * distal joint; the target T is where the finger flexed (30, 20, 10) puts it.
 *
 * Scenarios:
 *
 * 1. From rest, the fit reaches T within 1e-5 m and reports that residual.
 * 2. No joints and a zero rate are refused.
 * 3. With no collider the curl flexes every joint, the gap positive.
 * 4. A 0.2 m sphere centred on the finger's base keeps the chain where it is, and
 *    the gap is the proximal phalanx's own: its segment starts at the centre,
 *    so it lies 0.2 m inside, less that phalanx's radius (10 mm, wider than the
 *    8 and 6 mm of the phalanges after it); a zero step is refused.
 * 5. A chain without one positive radius per bone is refused.
 * 6. A thicker chain stops earlier on a small sphere in its path: each phalanx
 *    closes on its own radius.
 * 7. A 0.5 mm pin where the fingertip passes at 60 degrees of proximal flexion,
 *    far beyond the steps the curl skips unread from rest, still stops the
 *    proximal joint short of 60 degrees with the chain touching it.
 * 8. A 5 mm proximal overlap cannot admit either a deeper overlap or one that
 *    extends beyond the neutral footprint along two parallel cores.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers reaching, free curl, contact-limited curl and malformed joint or rate controls.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves a real stock digit fixture, then calls the fitting and curl operations directly. It compares the target residual and probes a collider at the finger base.
 * @evidence contracts/development/testing.md#independent-expectations Forward posing a stated bent digit supplies a reachable world target independently of the inverse solve. Without a collider the joints can curl, while the enclosing sphere yields no positive clearance at the initial pose.
 */
export async function test_engine_kinematics_digit_fit(): Promise<void> {
  const body: IHumanFixture = await humanFixture("m-average");
  const skeleton = body.skeleton;
  const jointAxes = AutoMovieEngineKinematics.skeletonJointAxes(
    skeleton,
    AutoMovieEngineHumanoidJointAxes,
  );
  const bones: AutoMovieHumanoidBone[] = [
    "leftIndexProximal",
    "leftIndexIntermediate",
    "leftIndexDistal",
  ];
  const rest: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: [],
  };
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
  const world: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
      skeleton,
      jointAxes,
      AutoMovieEngineHumanoidRestFrame,
      topology,
    ).prepareBones(bones).map;
  const [proximalIndex, middleIndex, distalIndex] = bones.map(
    (name: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[name],
  );
  const flexed: IAutoMoviePose = {
    ...rest,
    joints: bones.map((bone: AutoMovieHumanoidBone, i: number) => ({
      bone,
      flexion: [30, 20, 10][i]!,
      abduction: null,
      twist: null,
    })),
  };
  const target: IAutoMovieVector3 = world(flexed)[distalIndex!]!.worldPosition;
  const input: AutoMovieEngineKinematics.IDigitFit = {
    skeleton,
    bones,
    effector: {
      bone: "leftIndexDistal",
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
    },
    jointAxes,
    topology,
    restFrames: AutoMovieEngineHumanoidRestFrame,
  };

  // 1.
  const fitted = AutoMovieEngineKinematics.prepareFitDigitToTarget(input)(
    rest,
    target,
  );
  TestValidator.predicate(
    "reached",
    fitted.residual <= 1e-5 &&
      Math.abs(
        AutoMovieEngineVector3.distance(fitted.point, target) - fitted.residual,
      ) <= 1e-12,
  );

  // 2.
  TestValidator.predicate(
    "no joints",
    throwsError(
      (): unknown =>
        AutoMovieEngineKinematics.prepareFitDigitToTarget({
          ...input,
          bones: [],
        }),
      "needs the digit's joints",
    ),
  );
  TestValidator.predicate(
    "rate",
    throwsError(
      (): unknown =>
        AutoMovieEngineKinematics.prepareFitDigitToTarget({
          ...input,
          rate: 0,
        }),
      "rate must be positive",
    ),
  );

  // 3.
  const chain: IAutoMovieCurlChainUntilContact.IChain = {
    bones,
    tip: { x: 0, y: 0, z: 0 },
    radii: [0.01, 0.008, 0.006],
  };
  const curlInput: Omit<
    IAutoMovieCurlChainUntilContact.IInput,
    "pose" | "colliders"
  > = {
    skeleton,
    chains: [chain],
    jointAxes,
    topology,
    restFrames: AutoMovieEngineHumanoidRestFrame,
  };
  const curl: ReturnType<
    typeof AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact
  > = AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact(curlInput);
  const free = curl(rest, []);
  TestValidator.predicate(
    "free curl",
    free.chains[0]!.flexion.every((f: number): boolean => f > 0) &&
      free.chains[0]!.gap > 0,
  );

  // 4.
  const neutral: IAutoMovieResolvedBones = world(rest);
  const base: IAutoMovieVector3 = neutral[proximalIndex!]!.worldPosition;
  const blocked = curl(rest, [
    {
      shape: {
        id: "ball",
        material: "default",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        kind: "sphere",
        radius: 0.2,
      },
      frame: {
        position: base,
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
  ]);
  TestValidator.predicate(
    "blocked",
    blocked.chains[0]!.flexion.every((f: number): boolean => f === 0) &&
      Math.abs(blocked.chains[0]!.gap - (-0.2 - 0.01)) <= 1e-12,
  );
  TestValidator.predicate(
    "step",
    throwsError(
      (): unknown =>
        AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact({
          ...curlInput,
          step: 0,
        }),
      "curl step must be positive",
    ),
  );

  // 5.
  for (const radii of [
    [0.01, 0.008],
    [0.01, 0, 0.006],
  ])
    TestValidator.predicate(
      `radii ${JSON.stringify(radii)}`,
      throwsError(
        (): unknown =>
          AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact({
            ...curlInput,
            chains: [{ ...chain, radii }],
          })(rest, []),
        "one positive radius for each of its bones",
      ),
    );

  // 6. Each phalanx closes on its own radius: a small sphere where the distal
  // joint passes at 45 degrees of proximal flexion stops a thicker chain
  // earlier.
  const crossing: IAutoMovieVector3 = world({
    ...rest,
    joints: [
      {
        bone: "leftIndexProximal",
        flexion: 45,
        abduction: null,
        twist: null,
      },
    ],
  })[distalIndex!]!.worldPosition;
  function curled(radii: readonly number[]): readonly number[] {
    return AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact({
      ...curlInput,
      chains: [{ ...chain, radii }],
    })(rest, [
      {
        shape: {
          id: "pin",
          material: "default",
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieEngineQuaternion.identity(),
          },
          kind: "sphere",
          radius: 0.005,
        },
        frame: {
          position: crossing,
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    ]).chains[0]!.flexion;
  }
  const thin: readonly number[] = curled([0.008, 0.008, 0.008]);
  const thick: readonly number[] = curled([0.012, 0.012, 0.012]);
  TestValidator.predicate(
    "a thicker chain stops earlier",
    thick[0]! < thin[0]!,
  );

  // 7. A step is skipped unread only where the gap already read clears it, so
  // a thin pin far along the fingertip's path still stops the finger.
  const far: IAutoMovieVector3 = world({
    ...rest,
    joints: [
      {
        bone: "leftIndexProximal",
        flexion: 60,
        abduction: null,
        twist: null,
      },
    ],
  })[distalIndex!]!.worldPosition;
  const pinned = AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact({
    ...curlInput,
    chains: [{ ...chain, radii: [0.004, 0.004, 0.004] }],
  })(rest, [
    {
      shape: {
        id: "pin",
        material: "default",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        kind: "sphere",
        radius: 0.0005,
      },
      frame: {
        position: far,
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
  ]).chains[0]!;
  TestValidator.predicate(
    "a thin pin far along the path stops the finger",
    pinned.flexion[0]! > 50 &&
      pinned.flexion[0]! < 60 &&
      pinned.gap > 0 &&
      pinned.gap <= 1e-6,
  );

  // 8. An overlapping pair of parallel cores has the same depth everywhere.
  const proximal: IAutoMovieResolvedBone = neutral[proximalIndex!]!;
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    neutral[middleIndex!]!.worldPosition,
    base,
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(axis, { x: 0, y: 1, z: 0 }),
  );
  const orientation = AutoMovieEngineMath.rotationBetween(
    { x: 0, y: 1, z: 0 },
    axis,
  );
  const single: IAutoMovieCurlChainUntilContact.IChain = {
    bones: [bones[0]!],
    tip: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(proximal.worldRotation),
      axis,
    ),
    radii: [0.01],
  };
  const curlSingle: ReturnType<
    typeof AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact
  > = AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact({
    ...curlInput,
    chains: [single],
  });
  function adjacent(separation: number, direction: 1 | -1): number {
    return curlSingle(rest, [
      {
        shape: {
          id: "adjacent",
          material: "default",
          transform: {
            position: AutoMovieEngineVector3.scale(axis, direction / 2),
            rotation: orientation,
          },
          kind: "capsule",
          radius: 0.01,
          halfLength: AutoMovieEngineVector3.length(axis) / 2,
        },
        frame: {
          position: AutoMovieEngineVector3.addScaled(base, normal, separation),
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        restOverlap: {
          bone: bones[0]!,
          depth: 0.005,
          chainShare: 0.5,
          colliderShare: 0.5,
        },
      },
    ]).chains[0]!.gap;
  }
  TestValidator.predicate(
    "common roots may overlap only up to their depth and footprint",
    adjacent(0.015, -1) > 0 &&
      Math.abs(adjacent(0.012, -1) + 0.003) <= 1e-8 &&
      Math.abs(adjacent(0.015, 1) + 0.005) <= 1e-8,
  );
}
