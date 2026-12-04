import { AutoMovieEngineMotionChain } from "@automovie/engine";
import type { AutoMovieMotionInvertebrate } from "../../../legged/AutoMovieMotionInvertebrate";

/**
 * Stage lateral undulation of a nematode with its head held at the origin.
 *
 * Give head-to-tail link lengths and wavelength in metres, winding in
 * degrees, frequency in hertz and optional entry phase in turns. A
 * positive frequency travels toward the tail. Zero winding holds a
 * straight body. Read the leading-point frames in the local XZ plane, with
 * +Z forward. Use a separate world placement for any head travel.
 *
 * @param props The body lengths and prescribed undulation.
 * @returns The prepared chain or the wave kernel's refusal and correction.
 * @see {@link AutoMovieEngineMotionChain.wave} for admission and sampling.
 * @see {@link https://doi.org/10.1073/pnas.1003016107 | Fang-Yen et al. on travelling body waves in nematodes}
 */
export function wormUndulation(
  props: AutoMovieMotionInvertebrate.IWormUndulation,
): ReturnType<typeof AutoMovieEngineMotionChain.wave> {
  return AutoMovieEngineMotionChain.wave({
    ...props,
    type: "serpenoid",
    plane: { x: 1, y: 0, z: 0 },
  });
}
