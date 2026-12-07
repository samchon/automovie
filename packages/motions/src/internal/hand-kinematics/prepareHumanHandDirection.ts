import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanHandAxis,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import type { IHumanHandAxes } from "./IHumanHandAxes";
import { readHumanHandAxes } from "./readHumanHandAxes";

/**
 * Prepare a fixed hand's named axes for changing actual headings.
 * Parameter side: The unchanged acting hand; the ordinary right-side
 * fallback is preserved.
 * Returns: The stage of a named floor axis, whose reader gives a fresh world
 * vector for each requested yaw in degrees. The local axis stays fixed and each
 * query applies its own heading.
 */
export function prepareHumanHandDirection(
  side: AutoMovieHumanSide,
): (
  direction: AutoMovieMotionHumanHandAxis,
) => (yaw: number) => IAutoMovieVector3 {
  const axes: IHumanHandAxes = readHumanHandAxes(side);
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  return (direction: AutoMovieMotionHumanHandAxis) => {
    const local: IAutoMovieVector3 = axes[direction];
    return (yaw: number): IAutoMovieVector3 =>
      prepareHumanFramePoint({ origin, yaw })(local);
  };
}
