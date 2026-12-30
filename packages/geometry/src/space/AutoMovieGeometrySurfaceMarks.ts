import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareSurfaceMarks } from "../internal/surface-marks/prepareSurfaceMarks";

/**
 * The dents that solids press into a drawn surface, and what stays of them.
 *
 * A foot in snow, a wheel in mud, a ball in a pit and a sleeper on a mattress are one case: the surface lies
 * at least as deep as the solid stands in it. How deep that is comes from the motion, so nothing of soil
 * or filling is solved here.
 */
export namespace AutoMovieGeometrySurfaceMarks {
  /** A surface and what presses on it. All of it stands in the axes of the surface. */
  export interface IProps {
    /** Corners, three numbers each, metres. */
    readonly positions: ArrayLike<number>;

    /** Unit normal of each corner, outward. The surface gives way against it. */
    readonly normals: ArrayLike<number>;

    /** Three corners for each triangle. */
    readonly indices: ArrayLike<number>;

    /** Rising seconds at which the solids are given. Between two of them a depth changes evenly. */
    readonly seconds: readonly number[];

    /** The solids. */
    readonly presses: readonly IPress[];

    /** Depth that nothing passes, metres. */
    readonly greatest: number;

    /** Share of the greatest depth so far that stays, 0 to 1. */
    readonly keeps: number;
  }

  /** A solid that may press. */
  export interface IPress {
    /** Index in the rising seconds of the first local place. Defaults to zero. */
    readonly offset?: number;

    /** The solid. One of the kind `terrain` presses nothing. */
    readonly solid: IAutoMovieRigSolid;

    /** Where its link stands at each second, or `null` while it does not exist. */
    readonly places: readonly (IAutoMovieRigidTransform | null)[];
  }

  /** The surface, divided finely enough to show the dents. */
  export interface IPrepared {
    /**
     * Two earlier corners for each corner that was added, in whose middle it lies. Whatever a corner
     * carries, such as a texture coordinate, is the mean of the two.
     */
    readonly middles: Uint32Array;

    /** Three corners for each triangle. */
    readonly indices: Uint32Array;

    /** The corners that move at some second. */
    readonly moved: Uint32Array;

    /**
     * Read how deep each moved corner lies below its place at a second, metres.
     */
    readonly read: (second: number) => Float32Array;
  }

  /**
   * Divide a surface where solids press on it, and prepare its depth over time.
   *
   * @returns The surface. A solid without a face presses nothing and is an error, and so is a surface that
   *   would need more triangles than are drawn, whose dents are then coarser.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieResult<IPrepared, IAutoMovieGeometryError, IPrepared> {
    return prepareSurfaceMarks(props);
  }
}
