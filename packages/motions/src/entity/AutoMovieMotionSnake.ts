import {
  AutoMovieEngineMotionChain,
  type IAutoMovieEngineMotionChainWaveSerpenoid,
} from "@automovie/engine";

import { serpentine as serpentineImplementation } from "../internal/nonhuman-propulsion/snake-motion/serpentine";

/** Action templates for snake bodies. */
export namespace AutoMovieMotionSnake {
  /** Link lengths and the authored wave, with the ground plane selected by the action. */
  export type ISerpentine = Omit<
    IAutoMovieEngineMotionChainWaveSerpenoid,
    "type" | "plane"
  >;

  /**
   * Undulate a snake laterally with its head anchored.
   *
   * Use metres from head to tail, degrees for winding, hertz for frequency,
   * turns for entry phase and inverse metres for curvature bias. Zero
   * winding and bias hold a straight body.
   *
   * `at(t)` reads leading link frames in XZ with +Z pointing forward and
   * the head at the origin. Stage world travel separately. Ground-driven
   * advance and contacts require coupling the wave to a course and substrate.
   *
   * @param props Body lengths and wave settings for the shot.
   * @returns The prepared chain or the wave kernel's refusal and correction.
   * @see {@link AutoMovieEngineMotionChain.wave} for admission and sampling.
   * @see {@link https://doi.org/10.1186/s40638-014-0003-6 | Hirose's serpenoid curve in Rezapour et al. (2014), equations 43–44}
   */
  export function serpentine(
    props: ISerpentine,
  ): ReturnType<typeof AutoMovieEngineMotionChain.wave> {
    return serpentineImplementation(props);
  }
}
