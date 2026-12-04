import {
  AutoMovieEngineMotionChain,
  type IAutoMovieEngineMotionChainWaveTransverse,
} from "@automovie/engine";
import { bodyTail as bodyTailImplementation } from "../internal/nonhuman-propulsion/fish";

/** Body-wave actions for fish and eels. */
export namespace AutoMovieMotionFish {
  /** Head-to-tail link lengths and a lateral wave in the body's own frame. */
  export type IBodyTail = Omit<
    IAutoMovieEngineMotionChainWaveTransverse,
    "type" | "plane"
  >;

  /**
   * Drive a lateral body wave with the head anchored.
   *
   * Use a broad envelope for anguilliform motion. Concentrate it toward the
   * tail for subcarangiform, carangiform and thunniform motion. Keep it zero
   * through the last link's leading point for an ostraciiform stroke.
   *
   * Lengths and amplitudes are in metres. Keep the envelope finite,
   * nonnegative and zero at the head. Positive hertz sends the wave tailward.
   * Phase is in turns at film second zero and defaults to zero.
   *
   * In XZ with +Z ahead, `at(t)` reads leading link frames, `stretch(t)`
   * spans the displaced endpoints at fixed axial stations and `rate(t)`
   * reads local velocities.
   * Stage world travel separately. Stroke-driven travel needs propulsion,
   * and ray swimming needs a coupled pectoral-fin surface.
   *
   * @see {@link AutoMovieEngineMotionChain.wave} for preparation and sampling.
   * @see {@link https://doi.org/10.1109/48.757275 | Sfakiotakis et al., body-and-tail and paired-fin modes}
   * @see {@link https://doi.org/10.1186/s40638-014-0015-2 | Chowdhury et al., body-wave envelope}
   */
  export function bodyTail(
    props: IBodyTail,
  ): ReturnType<typeof AutoMovieEngineMotionChain.wave> {
    return bodyTailImplementation(props);
  }
}
