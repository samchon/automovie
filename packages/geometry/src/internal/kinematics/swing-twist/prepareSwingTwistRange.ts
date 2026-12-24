import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieSwingTwistBasis,
} from "@automovie/interface";

import { prepareSwingTwistRegion } from "../swing-twist-region/prepareSwingTwistRegion";
import { sameSwingTwistBasis } from "./sameSwingTwistBasis";
import { swingTwistBasisOf } from "./swingTwistBasisOf";

/** The last region of each constraint, since every reader of one joint asks for the same one. */
const PREPARED: WeakMap<IAutoMovieJointConstraint, IAutoMoviePreparedJointRotationFrame> =
  new WeakMap();

/**
 * Prepare the range of a joint that swings and twists.
 *
 * Everything comes from the joint and its constraint, which nobody changes afterwards.
 */
export function prepareSwingTwistRange(
  joint: IAutoMovieJointRotationFrame,
  constraint: IAutoMovieJointConstraint,
): IAutoMoviePreparedJointRotationFrame {
  const { axes, frame } = joint;
  const known: IAutoMoviePreparedJointRotationFrame | undefined = PREPARED.get(constraint);
  if (known?.axes === axes && known.frame === frame) return known;
  const swing: IAutoMovieSwingTwistBasis.IBasis = joint.swing ?? swingTwistBasisOf(axes);
  const prepared: IAutoMoviePreparedJointRotationFrame = {
    axes,
    frame,
    swing,
    region:
      known !== undefined && known.frame === frame && sameSwingTwistBasis(known.swing, swing)
        ? known.region
        : prepareSwingTwistRegion(constraint, { axes, frame, swing }),
  };
  PREPARED.set(constraint, prepared);
  return prepared;
}