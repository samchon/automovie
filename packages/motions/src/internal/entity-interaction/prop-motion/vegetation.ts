import { AutoMovieCoreWind } from "@automovie/core";

import type { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";

/**
 * Stage a branch, stalk or blade of grass bending in the shot's wind.
 *
 * @see AutoMovieCoreWind.prepare
 * @see AutoMovieCoreWind.sway
 */
export function vegetation(
  props: AutoMovieMotionProp.IVegetation,
): ReturnType<typeof AutoMovieCoreWind.sway> {
  const wind: ReturnType<typeof AutoMovieCoreWind.prepare> =
    AutoMovieCoreWind.prepare(props.wind);
  return wind.success ? AutoMovieCoreWind.sway(props.branch, wind.value) : wind;
}
