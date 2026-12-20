import type {
  IAutoMovieJointConstraint,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import { prepareNearestAngleAlias } from "../../rotation/rotationOperations/prepareNearestAngleAlias";

/** Prepare each candidate angle's full-turn alias nearest its box interval. */
export function prepareAlignJointAngles(
  constraint: IAutoMovieJointConstraint,
): (candidate: IAutoMovieResolvedJointAngles) => IAutoMovieResolvedJointAngles {
  const flexion: (angle: number) => number = prepareNearestAngleAlias(
    constraint.flexion,
  );
  const abduction: (angle: number) => number = prepareNearestAngleAlias(
    constraint.abduction,
  );
  const twist: (angle: number) => number = prepareNearestAngleAlias(
    constraint.twist,
  );
  return (
    candidate: IAutoMovieResolvedJointAngles,
  ): IAutoMovieResolvedJointAngles => ({
    flexion: flexion(candidate.flexion),
    abduction: abduction(candidate.abduction),
    twist: twist(candidate.twist),
  });
}
