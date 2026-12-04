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
   * Drive a lateral body-and-tail wave with the head anchored.
   *
   * Author a broad envelope for an eel's anguilliform stroke. Concentrate the
   * amplitude progressively closer to the tail for subcarangiform, carangiform
   * and thunniform strokes. For a tail-only ostraciiform stroke, set amplitude
   * to zero through the leading point of the final link.
   *
   * Give lengths, wavelength and sampled amplitudes in metres. The envelope
   * must be finite, nonnegative and zero at the head. Positive frequency in
   * hertz sends the wave toward the tail. Phase at film second zero is in
   * turns and defaults to zero.
   *
   * Prepare once and call `at(t)` for the leading frame of each link from head
   * to tail, +Z ahead. The wave moves in XZ. Use `stretch(t)` to span the
   * displaced endpoints at their fixed axial stations, and `rate(t)` for the
   * leading points' local velocities. Stage world travel separately. Deriving
   * swimming speed from the stroke requires a propulsion law. Rajiform and
   * mobuliform ray swimming require a coupled pectoral-fin surface primitive.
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
