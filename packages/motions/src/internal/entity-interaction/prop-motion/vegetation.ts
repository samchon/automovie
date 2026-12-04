import { AutoMovieEngineWind } from "@automovie/engine";
import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";

/**
 * Stage a branch, stalk or blade of grass bending in the shot's wind.
 *
 * Read the result in film seconds. It supplies the world bend axis,
 * the tip offset in metres and the local turn in degrees at any fraction
 * of the branch length. Reuse the wind seed for adjoining shots.
 *
 * @param props The placed branch and the shot's wind.
 * @returns The prepared bend or the original wind or branch refusal.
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
