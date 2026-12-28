import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieEnvironmentReliefNoise } from "./IAutoMovieEnvironmentReliefNoise";
import type { IAutoMovieEnvironmentReliefPlane } from "./IAutoMovieEnvironmentReliefPlane";

/**
 * Authored ground relief combining explicit height lines or a height grid with
 * an optional base plane and optional procedural noise in a stated order.
 *
 * Contact, slope, routes, water level and drawing read one height surface.
 * Crossing lines of different heights report their crossing point, and grids
 * that leave part of the parcel uncovered report the uncovered area.
 */
export interface IAutoMovieEnvironmentReliefShaped {
  /** Discriminator. */
  readonly type: "shaped";

  /** Base elevation plane; zero plane when absent. */
  readonly base?: IAutoMovieEnvironmentReliefPlane;

  /** Authored height lines shaping ridges, rims, trenches or profiles. */
  readonly lines?: readonly IAutoMovieEnvironmentReliefShaped.IHeightLine[];

  /** Optional regular height grid over a plan rectangle. */
  readonly grid?: IAutoMovieEnvironmentReliefShaped.IHeightGrid;

  /** Optional fractal noise combined with the authored shapes. */
  readonly noise?: IAutoMovieEnvironmentReliefNoise;

  /**
   * Order in which authored shapes and {@link noise} combine. Defaults to
   * `"shapes-then-noise"` when absent.
   */
  readonly order?: "shapes-then-noise" | "noise-then-shapes";
}

export namespace IAutoMovieEnvironmentReliefShaped {
  /** Open or closed plan polyline carrying explicit target heights in metres. */
  export interface IHeightLine {
    /**
     * Ordered plan points in parcel metres (`[x, z]`).
     *
     * @minItems 2
     */
    readonly points: readonly [IAutoMovieVector2, IAutoMovieVector2, ...IAutoMovieVector2[]];

    /**
     * Constant elevation in metres along the line, or one elevation per entry
     * of {@link points}.
     */
    readonly height: number | readonly number[];

    /** Closes the last point back to the first when `true`. */
    readonly closed?: boolean;

    /**
     * Horizontal blend distance in metres from the line into the surrounding
     * relief.
     *
     * @exclusiveMinimum 0
     */
    readonly falloffWidth: number;
  }

  /** Regular plan grid of elevations in metres. */
  export interface IHeightGrid {
    /** Parcel minimum X covered by the grid, metres. */
    readonly minX: number;
    /** Parcel maximum X covered by the grid, metres. */
    readonly maxX: number;
    /** Parcel minimum Z covered by the grid, metres. */
    readonly minZ: number;
    /** Parcel maximum Z covered by the grid, metres. */
    readonly maxZ: number;

    /**
     * Number of sample columns along X.
     *
     * @type uint32
     * @minimum 2
     */
    readonly cols: number;

    /**
     * Number of sample rows along Z.
     *
     * @type uint32
     * @minimum 2
     */
    readonly rows: number;

    /** Row-major elevations in metres (`rows * cols` entries). */
    readonly heights: readonly number[];
  }
}
