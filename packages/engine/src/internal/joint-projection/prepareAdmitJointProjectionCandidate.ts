import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";

/**
 * A reader that admits one rig-degree pair of a query's mobile coordinates, in
 * clinical order, through the query's live clamp.
 */
export function prepareAdmitJointProjectionCandidate(
  first: IPrepareClinicalAxisClinicalAxis,
  second: IPrepareClinicalAxisClinicalAxis | undefined,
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
