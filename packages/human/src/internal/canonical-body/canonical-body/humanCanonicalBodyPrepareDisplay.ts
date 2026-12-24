import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanBindBone,
  IAutoMovieHumanCanonicalBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { AutoMovieHumanoidRestFrame } from "../../../rom/AutoMovieHumanoidRestFrame";
import { humanCanonicalBodyFlip } from "./humanCanonicalBodyFlip";
import { prepareHumanDisplay } from "./prepareHumanDisplay";

/**
 * Prepare one body's repeated placements in Human's registered frame.
 *
 * Pre-indexes carrier indices and local joint offsets once into flat arrays
 * (following `ozz-animation`'s flat pre-indexed joint traversal,
 * `ozz-animation/src/animation/runtime/local_to_model_job.cc`, MIT) and fuses
 * carrier offset rotation with reflection into Human's display frame without
 * intermediate `IPlacement`, `Vector3` or `Quaternion` allocations per bone.
 */
export function humanCanonicalBodyPrepareDisplay(
  body: IAutoMovieHumanCanonicalBody.IBody,
): IAutoMovieHumanCanonicalBody.IDisplay {
  const bones: IAutoMovieHumanBindBone[] = body.joints.map(
    (j: IAutoMovieHumanCanonicalBody.IJoint): IAutoMovieHumanBindBone => ({
      bone: j.bone,
      parent: j.parent,
      position: humanCanonicalBodyFlip(j.position),
      tip: j.tip === null ? null : humanCanonicalBodyFlip(j.tip),
      radius: j.radius,
      ...(j.section === undefined ? {} : { section: j.section }),
      ...(j.wristRadius === undefined ? {} : { wristRadius: j.wristRadius }),
      ...(j.heel === undefined ? {} : { heel: humanCanonicalBodyFlip(j.heel) }),
      ...(j.heelMiddle === undefined ? {} : { heelMiddle: humanCanonicalBodyFlip(j.heelMiddle) }),
      ...(j.heelBreadth === undefined ? {} : { heelBreadth: j.heelBreadth }),
      ...(j.ballMiddle === undefined ? {} : { ballMiddle: humanCanonicalBodyFlip(j.ballMiddle) }),
      ...(j.ballBreadth === undefined ? {} : { ballBreadth: j.ballBreadth }),
    }),
  );
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieGeometryKinematicsOperations.indexSkeletonTopology(body.skeleton);
  const resolvePose: (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] =
    AutoMovieGeometryKinematicsOperations.prepareResolvePose(
      body.skeleton,
      AutoMovieGeometryHumanoidJointAxes,
      AutoMovieHumanoidRestFrame,
      topology,
    );
  const display = prepareHumanDisplay(body, bones, (name) =>
    topology.reachableBones.indexOf(name),
  );
  return { bones, posed: (pose) => display.posed(resolvePose(pose)) };
}
