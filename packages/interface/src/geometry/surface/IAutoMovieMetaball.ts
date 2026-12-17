import type { AutoMovieVector3Tuple } from "../primitive/AutoMovieVector3Tuple";

/**
 * Editable compact cubic field for one independently meshed part.
 *
 * Version 1 adds positive densities and places the boundary at density one.
 * Store separate fields for parts that must remain separate on contact.
 */
export interface IAutoMovieMetaball {
  /** Kernel and unit convention. */
  version: 1;

  /** Elements with unique IDs within this field. */
  balls: IAutoMovieMetaball.IBall[];
}

export namespace IAutoMovieMetaball {
  /** One spherical contribution in the part's local frame. */
  export interface IBall {
    /** Stable nonblank editing key. */
    id: string;

    /** Finite XYZ coordinates in metres. */
    center: AutoMovieVector3Tuple;

    /**
     * Positive finite support radius in metres, where the contribution ends.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * Positive finite peak density. At eight the isolated surface radius is radius / sqrt(2).
     *
     * @exclusiveMinimum 0
     */
    strength: number;
  }
}
