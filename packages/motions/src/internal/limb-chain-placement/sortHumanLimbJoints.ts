import { AutoMovieEngineText } from "@automovie/engine";
import type { IAutoMovieJointPose } from "@automovie/interface";

function sorted(joints: readonly IAutoMovieJointPose[]): IAutoMovieJointPose[] {
  return [...joints].sort(order);
}

export { sorted as sortHumanLimbJoints };

/**
 * Original stable name-order comparator; duplicate names retain input order.
 */
function order(a: IAutoMovieJointPose, b: IAutoMovieJointPose): number {
  return AutoMovieEngineText.compareCodeUnits(a.bone, b.bone);
}
