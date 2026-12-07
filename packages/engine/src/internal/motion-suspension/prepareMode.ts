import type { IAutoMovieVector3 } from "@automovie/interface";

import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import type { ISpring } from "./ISpring";
import type { IMode } from "./IMode";

/**
 * One mode with its fixed frequency and drive conversion.
 */
export function prepareMode(
  spring: ISpring,
  component: (a: IAutoMovieVector3) => number,
  gradient?: number,
): IMode {
  const omega: number = 2 * Math.PI * spring.frequency;
  const squared: number = omega * omega;
  const gain: number =
    gradient === undefined
      ? -1
      : squared * (gradient / STANDARD_GRAVITY);
  return {
    omega,
    squared,
    damping: spring.damping,
    drive: (a: IAutoMovieVector3): number => gain * component(a),
  };
}
