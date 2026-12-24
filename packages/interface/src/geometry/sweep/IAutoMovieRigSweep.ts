import type { IAutoMovieSweep } from "./IAutoMovieSweep";

/**
 * Authored geometry and compiled bone-buffer attachments for a retained sweep
 * rig.
 */
export namespace IAutoMovieRigSweep {
  /**
   * Rest sweep, optional compiled bone indices and volume-compensation choice
   * for a reusable rig.
   */
  export interface IProps {
    /**
     * Compiled rig's borrowed rest sweep in model metres. Keep authored
     * geometry stable while compiled slots use it.
     */
    sweep: IAutoMovieSweep;

    /**
     * Optional mapping into the later bone buffer. Omission leaves the sweep at
     * rest.
     *
     * The rig checks array lengths. Supply valid bone-buffer indices and one or
     * two indices per station.
     */
    binding?: IPropsBinding;

    /**
     * Largest share of the volume at rest by which a posed one may differ from it.
     * The scale of bound two-bone stations is then settled to it, and girth
     * multipliers are applied afterward. Omission leaves the volume free. Where no
     * scale reaches the volume at rest, the nearest is kept and the miss is told.
     *
     * @exclusiveMinimum 0
     */
    volumeDeviation?: number;
  }

  /** Compiled bone-buffer assignments aligned with the sweep's rest data. */
  export interface IPropsBinding {
    /**
     * One nonnegative integer bone-buffer index per spine control in spine
     * order. This retained array must keep the same identities.
     */
    points: number[];

    /**
     * One retained list of one or two bone-buffer indices per station. Supply
     * indices valid in each later pose buffer.
     */
    stations: number[][];
  }
}
