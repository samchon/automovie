import type {
  IAutoMovieMotionGroundFit,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { FitReader } from "./FitReader";
import { prepare } from "./prepare";

/**
 * Prepare a body placement from one ground height per support point.
 */
export function groundFitPreparePlacement(
  props: Omit<IAutoMovieMotionGroundFit.IProps, "placement">,
): FitReader<Pick<IAutoMovieMotionGroundFit.IFit, "placement">> {
  return prepare(
    props,
    (
      placement: IAutoMovieTransform,
    ): Pick<IAutoMovieMotionGroundFit.IFit, "placement"> => ({ placement }),
  );
}
