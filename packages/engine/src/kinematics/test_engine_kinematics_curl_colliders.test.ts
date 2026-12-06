import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineKinematicsChains,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMoviePose,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanFixture } from "../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A curled chain's gap is the least over every collider, whichever colliders
 * its reading skips by their bounds, including colliders it lies inside.
 *
 * Fixture: the average adult's left index finger at rest, phalanx radii 10, 8
 * and 6 mm. The proximal phalanx's segment starts at the finger's base, so a
 * sphere centred there holds it: its signed distance to the sphere is minus the
 * sphere's radius, and its gap that less the phalanx's 10 mm radius. A chain
 * inside a collider does not move, and its reported gap is the least over the
 * colliders.
 *
 * Scenarios:
 *
 * 1. A 50 mm sphere at the base, listed first, and a 200 mm sphere at the base,
 *    listed second: the chain stays at rest and its gap is the deeper sphere's,
 *    -0.2 - 0.01 m, not the first one's.
 * 2. The same with a 10 mm sphere 10 m away added between them: the far sphere
 *    changes neither the angles nor the gap.
 * 3. The 50 mm sphere alone: the gap is -0.05 - 0.01 m.
 */
export async function test_engine_kinematics_curl_colliders(): Promise<void> {
  const { skeleton } = await humanFixture("m-average");
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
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
  const resolution = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
    skeleton,
    jointAxes,
    AutoMovieEngineHumanoidRestFrame,
    topology,
  );
  const base: IAutoMovieVector3 = resolution
    .prepareBones(["leftIndexProximal"])
    .resolve(rest)[0]!.worldPosition;
  const curl = AutoMovieEngineKinematicsChains.prepareCurlChainUntilContact({
    skeleton,
    chains: [{ bones, tip: { x: 0, y: 0, z: 0 }, radii: [0.01, 0.008, 0.006] }],
    jointAxes,
    restFrames: AutoMovieEngineHumanoidRestFrame,
    topology,
    resolution,
  });

  /** A sphere collider of a radius centred at a world point. */
  function sphere(
    id: string,
    radius: number,
    at: IAutoMovieVector3,
  ): IAutoMovieCurlChainUntilContact.ICollider {
    return {
      shape: {
        id,
        material: "default",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        kind: "sphere",
        radius,
      },
      frame: { position: at, rotation: AutoMovieEngineQuaternion.identity() },
    };
  }

  const shallow: IAutoMovieCurlChainUntilContact.ICollider = sphere(
    "shallow",
    0.05,
    base,
  );
  const deep: IAutoMovieCurlChainUntilContact.ICollider = sphere(
    "deep",
    0.2,
    base,
  );
  const far: IAutoMovieCurlChainUntilContact.ICollider = sphere("far", 0.01, {
    x: base.x + 10,
    y: base.y,
    z: base.z,
  });

  // 1.
  const both: IAutoMovieCurlChainUntilContact.IChainResult = curl(rest, [
    shallow,
    deep,
  ]).chains[0]!;
  TestValidator.predicate(
    "the chain inside both spheres stays at rest",
    both.flexion.every((f: number): boolean => f === 0),
  );
  TestValidator.predicate(
    "its gap is the deeper sphere's",
    nclose(both.gap, -0.2 - 0.01, 1e-12),
  );

  // 2.
  const skipped: IAutoMovieCurlChainUntilContact.IChainResult = curl(rest, [
    shallow,
    far,
    deep,
  ]).chains[0]!;
  TestValidator.predicate(
    "a far sphere changes no angle",
    skipped.flexion.length === both.flexion.length &&
      skipped.flexion.every(
        (f: number, i: number): boolean => f === both.flexion[i],
      ),
  );
  TestValidator.predicate(
    "a far sphere changes no gap",
    skipped.gap === both.gap,
  );

  // 3.
  TestValidator.predicate(
    "the shallow sphere alone gives its own gap",
    nclose(curl(rest, [shallow]).chains[0]!.gap, -0.05 - 0.01, 1e-12),
  );
}
