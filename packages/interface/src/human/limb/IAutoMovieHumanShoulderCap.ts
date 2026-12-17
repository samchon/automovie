/**
 * The outer upper-arm edge at glenohumeral height, with its girth-derived
 * radius.
 *
 * The interface package owns these declarations; AutoMovieHumanShoulderCap in
 * Human supplies their runtime values.
 */
export namespace IAutoMovieHumanShoulderCap {
  /** The arm's outer edge at the glenohumeral centre's height. */
  export interface IEdge {
    /** Bind direction toward the elbow, in anterior, superior and lateral axes with negative Y. */
    humerus: readonly [number, number, number];

    /** Height of the glenohumeral centre, mm. */
    y: number;

    /** Lateral place of the glenohumeral centre, mm. */
    z: number;

    /**
     * Biceps circumference divided by 2 pi, mm.
     *
     * @exclusiveMinimum 0
     */
    radius: number;
  }
}
