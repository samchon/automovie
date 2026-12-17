import type { IAutoMovieHumanShoulderOutline } from "../limb/IAutoMovieHumanShoulderOutline";

/**
 * Type contracts exchanged by AutoMovieHumanDeltoidCap; runtime evaluation
 * remains in Human.
 */
export namespace IAutoMovieHumanDeltoidCap {
  /**
   * Horizontal ellipse in millimetres, with +X anterior and +Z lateral.
   *
   * At phase t, the offsets from the centre are
   * (halfChord cos t + skew sin t, rz sin t).
   */
  export interface IOval {
    /** Forward place of the centre, mm. */
    x: number;

    /** Lateral place of the centre, mm. */
    z: number;

    /**
     * Forward support radius, mm.
     *
     * @exclusiveMinimum 0
     */
    rx: number;

    /**
     * Lateral support radius, mm.
     *
     * @exclusiveMinimum 0
     */
    rz: number;

    /** Signed forward offset of the outermost point from the centre, mm. */
    skew: number;

    /**
     * Half the forward chord through the centre, mm.
     *
     * @exclusiveMinimum 0
     */
    halfChord: number;
  }

  /** What the cap reads. */
  export interface IInput {
    /** Shoulder-to-elbow direction in the section frame, with negative Y. */
    humerus: readonly [number, number, number];

    /** The glenohumeral centre `[x, y, z]`, mm. */
    glenohumeral: readonly [number, number, number];

    /** The cap's outline from the centre's height to the shoulder point. */
    outline: IAutoMovieHumanShoulderOutline;
  }
}
