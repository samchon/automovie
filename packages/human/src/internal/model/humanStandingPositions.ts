import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStandingPositions } from "./IHumanStandingPositions";

/** Read the calibrated centre of each joint and the far end of its segment. */
export function humanStandingPositions(
  skeleton: IAutoMovieHumanSharedSkeleton,
): IHumanStandingPositions {
  const centres: Map<AutoMovieHumanJointName, IAutoMovieVector3> = new Map();
  const tips: Map<AutoMovieHumanJointName, IAutoMovieVector3> = new Map();
  for (const line of skeleton.centerlines)
    for (const [index, station] of line.stations.entries()) {
      const next: IAutoMovieVector3 | undefined = line.stations[index +
        1]?.position;
      for (const joint of station.joints) {
        centres.set(joint, station.position);
        if (next !== undefined) tips.set(joint, next);
      }
    }
  return { centres, tips };
}
