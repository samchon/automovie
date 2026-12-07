import { AutoMovieEngineWind } from "@automovie/engine";

import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";

/**
 * Stage a branch, stalk or blade of grass bending in the shot's wind.
 *
 * @see AutoMovieEngineWind.prepare
 * @see AutoMovieEngineWind.sway
 */
export function vegetation(
  props: AutoMovieMotionProp.IVegetation,
): ReturnType<typeof AutoMovieEngineWind.sway> {
  const wind: ReturnType<typeof AutoMovieEngineWind.prepare> =
    AutoMovieEngineWind.prepare(props.wind);
  return wind.success
    ? AutoMovieEngineWind.sway(props.branch, wind.value)
    : wind;
}
