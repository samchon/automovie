import {
  AutoMovieEngineMotionChain,
  type IAutoMovieEngineMotionChainWaveSerpenoid,
} from "@automovie/engine";
import { serpentine as serpentineImplementation } from "../internal/nonhuman-propulsion/snake";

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
   * Give link lengths in metres from head to tail, winding in degrees, and
   * frequency in hertz. `phase` sets the entry shape in turns and `bias`
   * sets steady curvature in inverse metres. A zero winding and zero bias
   * hold a straight body.
   *
   * Prepare once and call `at(t)` for rigid link frames at any second. Each
   * frame sits at the link's leading point with +Z pointing toward its front.
   * Frames lie in the chain's XZ plane, with its head at the origin. Stage
   * world travel separately as an authored placement. Ground-driven advance
   * and support contacts require a chain command that couples the wave to a
   * course and substrate.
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
