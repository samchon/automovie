import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read calibrated joint centres and the middle fingertip for hand length. */
export function humanStandingPositions(
  skeleton: IAutoMovieHumanSharedSkeleton,
): ReadonlyMap<AutoMovieHumanJointName, IAutoMovieVector3> {
  const positions: Map<AutoMovieHumanJointName, IAutoMovieVector3> = new Map();
  for (const line of skeleton.centerlines)
    for (const [index, station] of line.stations.entries())
      for (const joint of station.joints)
        positions.set(joint, joint.endsWith("MiddleDistal") ? line.stations[index + 1]!.position : station.position);
  return positions;
}
