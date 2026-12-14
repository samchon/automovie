import type { IAutoMovieMotionGroundFit } from "@automovie/interface";

import type { FitReader } from "./FitReader";
import { prepare } from "./prepare";
import { withResiduals } from "./withResiduals";

/**
 * Prepare the placement of a body on its support points.
 */
export function groundFitPrepareFit(
  props: Omit<IAutoMovieMotionGroundFit.IProps, "placement">,
): FitReader<IAutoMovieMotionGroundFit.IFit> {
  return prepare(props, withResiduals);
}
