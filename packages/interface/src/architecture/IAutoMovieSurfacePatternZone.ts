import type { AutoMovieSurfacePatternGenerator } from "./AutoMovieSurfacePatternGenerator";
import type { IAutoMoviePatternPoint } from "./IAutoMoviePatternPoint";

/**
 * One area of the host face filled by one module program.
 *
 * Every module the generator returns is clipped to {@link region}, so a zone
 * owns exactly the pieces inside it. A neighbouring zone meets it along a
 * shared border that the neighbour scan measures across. An occurrence of this
 * zone is identified as `<zone id>/<module id>`.
 */
export interface IAutoMovieSurfacePatternZone {
  /** Stable, non-blank zone id, unique inside one pattern. */
  id: string;

  /**
   * Convex-position face-local point set with at least three non-collinear
   * points and no interior/duplicate points. The run canonicalizes hull order
   * rather than preserving the authored ring and refuses overlap above its area
   * tolerance.
   *
   * @minItems 3
   */
  region: IAutoMoviePatternPoint[];

  /** Face-local metre position of lattice cell `(0, 0)`. */
  origin: IAutoMoviePatternPoint;

  /**
   * Lattice pitch in metres; the generator runs once per cell, over at most
   * `AutoMovieCoreMaxPatternCells` cells.
   */
  period: IAutoMovieSurfacePatternZone.IPeriod;

  /**
   * How far in metres a generated module may reach from its cell origin.
   *
   * The lattice is enumerated wide enough to visit every cell whose modules
   * could touch the region. Only the author's stated reach makes that knowable.
   * A module with a corner beyond it is refused with a throw rather than
   * silently dropped at the region's edge.
   */
  reach: IAutoMovieSurfacePatternZone.IReach;

  /**
   * {@link IAutoMovieMaterial} id this zone's modules carry, or `null` when its
   * placements name no material.
   */
  material: string | null;

  /** The author's pure module program for this zone. */
  generate: AutoMovieSurfacePatternGenerator;
}

/** Lattice pitch and module reach of a surface pattern zone. */
export namespace IAutoMovieSurfacePatternZone {
  /** Lattice pitch along the face's U and V axes, in metres. */
  export interface IPeriod {
    /**
     * Cell pitch along U, strictly above zero.
     *
     * @exclusiveMinimum 0
     */
    u: number;

    /**
     * Cell pitch along V, strictly above zero.
     *
     * @exclusiveMinimum 0
     */
    v: number;
  }

  /**
   * Greatest distance a generated module's corner may lie from its cell origin
   * along the face's U and V axes, in metres.
   */
  export interface IReach {
    /**
     * Greatest reach along U, strictly above zero.
     *
     * @exclusiveMinimum 0
     */
    u: number;

    /**
     * Greatest reach along V, strictly above zero.
     *
     * @exclusiveMinimum 0
     */
    v: number;
  }
}
