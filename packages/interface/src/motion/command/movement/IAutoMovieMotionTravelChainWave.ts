import type { IAutoMovieMotionTravelWave } from "./IAutoMovieMotionTravelWave";
import type { IAutoMovieMotionWaveSerpenoid } from "./IAutoMovieMotionWaveSerpenoid";

/**
 * A traveling wave measured on the bound entity's rest chain.
 *
 * Read stations from the model origin through the ordered hinge pivots
 * along negative model Z to the named total length. Refuse disconnected,
 * out-of-order or coincident stations. Derive link lengths once per rig.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionTravelChainWave extends Pick<
  IAutoMovieMotionTravelWave,
  "plane" | "frequency" | "phase"
> {
  readonly type: "chainWave";
  /** Ordered hinge ids, from head to tail. */
  readonly hinges: readonly string[];
  /** Name of a positive model dimension in metres. */
  readonly length: string;
  /**
   * Wavelength as a fraction of total chain length.
   *
   * @exclusiveMinimum 0
   */
  readonly wavelengthRatio: number;
  readonly shape: IAutoMovieMotionWaveSerpenoid | IAutoMovieMotionTravelChainWave.IQuadratic;
}

export namespace IAutoMovieMotionTravelChainWave {
  /** Scale the terminal amplitude by the squared fraction of length traversed. */
  export interface IQuadratic {
    readonly type: "quadratic";
    /**
     * Terminal amplitude divided by total chain length.
     *
     * @minimum 0
     */
    readonly tailRatio: number;
  }
}
