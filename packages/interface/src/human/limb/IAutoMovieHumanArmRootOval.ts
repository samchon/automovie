import type { IAutoMovieHumanShoulderOutline } from "./IAutoMovieHumanShoulderOutline";

/**
 * Type contracts exchanged by AutoMovieHumanArmRootOval; runtime evaluation
 * remains in Human.
 */
export namespace IAutoMovieHumanArmRootOval {
  /** What the oval reads. */
  export interface IInput {
    /** Bind direction toward the elbow, in anterior, superior and lateral axes with negative Y. */
    humerus: readonly [number, number, number];

    /** The glenohumeral centre `[x, y, z]`, mm. */
    glenohumeral: readonly [number, number, number];

    /**
     * Biceps circumference divided by 2 pi, mm.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /** The cap's outline from the centre's height to the shoulder point. */
    cap: IAutoMovieHumanShoulderOutline;
  }
}
