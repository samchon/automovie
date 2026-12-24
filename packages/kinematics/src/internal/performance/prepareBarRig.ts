import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";

import type { IClockFacts } from "./IClockFacts";
import type { IRig } from "./retainedRigs";

/** Prepare entry FK only for a dependent fall or measured hand approach. */
export function prepareBarRig(
  { skeleton, sites, geometry, segments }: NonNullable<IClockFacts["bars"]>[number],
): IRig {
  const pose = K.prepareResolvePose(
    skeleton,
    AutoMovieGeometryHumanoidJointAxes,
    AutoMovieHumanoidRestFrame,
  );
  return {
    human: true,
    skeleton,
    geometry,
    segments,
    parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])),
    sites: new Map(
      sites.map(({ name, bone, frame }) => [name, { bone, frame }]),
    ),
    resolve: (input) => K.indexResolvedBones(pose(input)),
  };
}
