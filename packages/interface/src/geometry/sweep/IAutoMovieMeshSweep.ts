import type { IAutoMovieSweep } from "./IAutoMovieSweep";

/** Division, ends and shading of a sweep's triangles. */
export namespace IAutoMovieMeshSweep {
  /**
   * A sweep and how finely it is drawn.
   *
   * The texture runs in metres round the section and along the spine, and in the metres of
   * the section plane on the ends.
   */
  export interface IProps {
    /** The form in model metres. */
    sweep: IAutoMovieSweep;

    /**
     * Metres that the triangles may lie off the form. It decides the rows and columns that
     * are not stated. Omission selects 0.001.
     *
     * @exclusiveMinimum 0
     */
    deviation?: number;

    /**
     * Shares of the spine at which a ring stands, increasing from 0 to 1. Omission
     * places a ring at every point, station and knot and divides what bends between them.
     *
     * @minItems 2
     */
    rows?: readonly number[];

    /**
     * Points round each curved loop. A polygon keeps its corners. Omission takes the fewest
     * that keep the deviation.
     *
     * @minimum 3
     * @maximum 9007199254740991
     * @multipleOf 1
     */
    columns?: number;

    /**
     * Whether flat ends close the form round its holes. Omission closes them. A form whose
     * last ring is its first one again has no ends.
     */
    caps?: boolean;

    /**
     * Flat walls give every triangle its own normal. Smooth walls share one at each point.
     * The ends are flat with either. Omission selects flat.
     */
    shading?: "flat" | "smooth";

    /** What the surface follows. Omission gives a mesh without a skin. */
    joints?: IJoints;
  }

  /** Joints that carry the surface by shares stated along the spine. */
  export interface IJoints {
    /** Names of the joints, each once. */
    names: readonly string[];

    /**
     * Shares in increasing order, at least one. They run straight from one place to
     * the next, and the first and last hold to the ends.
     *
     * @minItems 1
     */
    stations: readonly IJointStation[];
  }

  /** How much each joint carries at one share of the spine. */
  export interface IJointStation {
    /**
     * Share of the spine's length by its chords.
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;

    /** One share of each joint in the order of the names. They sum to one. */
    weights: readonly number[];
  }
}
