import type {
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistChartPosition,
} from "@automovie/interface";

import { prepareSwingTwistChartPlacement } from "./prepareSwingTwistChartPlacement";
import { prepareSwingTwistRadius } from "./prepareSwingTwistRadius";

export function prepareSwingTwistPlaced(
  joint: IAutoMoviePreparedJointRotationFrame,
): (place: IAutoMovieSwingTwistChartPosition) => IAutoMovieQuaternion {
  return prepareSwingTwistChartPlacement(joint, prepareSwingTwistRadius(joint));
}
