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
   * A broad envelope swims anguilliform; one concentrated toward the tail
   * swims subcarangiform to thunniform; one zero through the last link's
   * leading point swims ostraciiform. Lengths and amplitudes are in metres,
   * and the envelope is nonnegative and zero at the head. Positive hertz sends
   * the wave tailward. Phase is in turns at film second zero, zero by default.
   *
   * In XZ with +Z ahead, `at(t)` reads leading link frames, `stretch(t)`
   * spans the displaced endpoints at fixed axial stations and `rate(t)`
   * reads local velocities. World travel, propulsion and ray swimming's
   * pectoral-fin surface are staged separately.
   *
   * @param props The link lengths, wave timing and amplitude envelope.
   * @returns The prepared chain or the wave kernel's refusal and correction.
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
