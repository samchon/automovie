import { AutoMovieCoreMotionHop } from "@automovie/core";

import type { AutoMovieMotionFrog } from "../../../primitives/legged/amphibian/AutoMovieMotionFrog";

/**
 * Stage repeated vertical hops at one ground point.
 *
 * @see {@link AutoMovieCoreMotionHop.prepare} for admission and sampling.
 * @see {@link https://doi.org/10.1016/0021-9290(89)90224-8 | Blickhan's spring-mass model}
 * @see {@link https://github.com/ethz-adrl/towr/blob/d6c6787aba07/towr/src/monoped_gait_generator.cc | TOWR's repeated stance and flight}
 * @see {@link https://doi.org/10.1002/jmor.20504 | Reilly et al. on takeoff and landing across frog species}
 */
export function hop(
  props: AutoMovieMotionFrog.IHop,
): ReturnType<typeof AutoMovieCoreMotionHop.prepare> {
  return AutoMovieCoreMotionHop.prepare({
    ...props,
    direction: { x: 0, y: 0, z: 1 },
  });
}
