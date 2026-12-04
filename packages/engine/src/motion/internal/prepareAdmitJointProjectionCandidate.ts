import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IJointProjectionClamp } from "../../internal/joint-projection/IJointProjectionClamp";
import type { prepareClinicalAxis } from "./prepareClinicalAxis";

/*
 * A reader that admits one rig-degree pair of a query's mobile coordinates, in
 * clinical order, through the query's live clamp.
 */
export function prepareAdmitJointProjectionCandidate(
  first: prepareClinicalAxis.IClinicalAxis,
  second: prepareClinicalAxis.IClinicalAxis | undefined,
): (clamp: IJointProjectionClamp, x: number, y: number) => IAutoMovieJointPose {
  const candidate: (
    reference: IAutoMovieJointPose,
    x: number,
    y: number,
  ) => IAutoMovieJointPose =
    second === undefined
      ? (reference: IAutoMovieJointPose, x: number): IAutoMovieJointPose =>
          first.moved(reference, first.clinical(x))
      : (
          reference: IAutoMovieJointPose,
          x: number,
          y: number,
        ): IAutoMovieJointPose =>
          second.moved(
            first.moved(reference, first.clinical(x)),
            second.clinical(y),
          );
  return (
    clamp: IJointProjectionClamp,
    x: number,
    y: number,
  ): IAutoMovieJointPose =>
    clamp.admit(clamp.props.clamp, candidate(clamp.reference, x, y));
}
