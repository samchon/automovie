import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSurfaceLayer } from "../internal/surface-marks/prepareSurfaceLayer";
import type { AutoMovieGeometrySurfaceMarks } from "./AutoMovieGeometrySurfaceMarks";

/**
 * Matter that lies over a surface as a depth, and what passing solids leave of it.
 *
 * Foam on a head, plaster on a wall and snow on the ground are one case. Each corner of the
 * surface has one depth along its normal. Solids lower it to their own surface and matter that
 * is laid down raises it. Matter that leaves by itself lowers every depth by one share. Nothing
 * slides or flows from corner to corner.
 */
export namespace AutoMovieGeometrySurfaceLayer {
  /** A surface, the matter over it and what passes. All of it stands in the axes of the surface. */
  export interface IProps {
    /** Corners, three numbers each, metres. Corners at one place count as one. */
    readonly positions: ArrayLike<number>;

    /** Three corners for each triangle, counterclockwise as seen from outside. */
    readonly indices: ArrayLike<number>;

    /** Unit direction against gravity when the matter begins to lie there. */
    readonly up: IAutoMovieVector3;

    /**
     * Steepest slope at which the matter stays, degrees. From 90 on it sticks to every face.
     *
     * A patch bears only on faces that are no steeper than this against `up`. A lay stays on any face,
     * because the surface can have turned since. The slope of a heap is measured from the surface below
     * it, and a solid can cut the matter steeper.
     */
    readonly repose: number;

    /** Rising seconds of the rows. Between two of them a depth changes evenly. */
    readonly seconds: readonly number[];

    /** What lies there at the first of them. */
    readonly patches: readonly IPatch[];

    /** What is laid down later. */
    readonly lays: readonly ILay[];

    /** The solids that take matter off. */
    readonly presses: readonly AutoMovieGeometrySurfaceMarks.IPress[];

    /**
     * Cubic metres that leave without a solid in each row, since the one before it. The matter
     * gets thinner by one share everywhere, and no more leaves than lies there. Absent, none do.
     */
    readonly leaves?: readonly number[];
  }

  /** Matter of one depth. */
  export interface IPatch {
    /** Metres along the normal. */
    readonly depth: number;

    /**
     * The round place that it covers, or `null` for the whole surface. It rises from its rim at the
     * repose, and less steeply where other round patches or lays share the slope with it.
     */
    readonly within: { readonly place: IAutoMovieVector3; readonly radius: number } | null;
  }

  /** Matter that lands around the corner nearest to a place. */
  export interface ILay {
    /** Index in the rising seconds of the first local place and volume. Defaults to zero. */
    readonly offset?: number;

    /** The place at each second, or `null` while there is none. */
    readonly places: readonly (IAutoMovieVector3 | null)[];

    /** Cubic metres that land in each row, since the one before it. */
    readonly volumes: readonly number[];

    /**
     * Least radius over which each row spreads, metres. The whole track spreads wider where its heaps,
     * together with other lays and round patches, would stand steeper than the repose.
     */
    readonly radius: number;
  }

  /** The part of the surface that ever bears matter. */
  export interface IPrepared {
    /** Its corners without the matter, three numbers each. */
    readonly positions: Float64Array;

    /** Unit normal of each corner. */
    readonly normals: Float64Array;

    /** Three corners for each triangle. */
    readonly indices: Uint32Array;

    /**
     * Read the depth over each corner at a second, metres.
     */
    readonly read: (second: number) => Float32Array;

    /** Cubic metres that were laid down. Less than was asked where there was no place for it. */
    readonly laid: number;

    /** Cubic metres that the solids took off or that left without one. */
    readonly taken: number;
  }

  /**
   * Work out the matter over a surface for all seconds.
   *
   * @returns The matter. A solid without a face takes nothing off and is an error, and so is a
   *   surface that would need more triangles than are drawn, whose matter is then coarser. Heaps are
   *   laid for an even surface, so they are an error with the steepest slope where a border, a bend or
   *   an uneven division leaves them more than half a degree above the repose along an edge between two
   *   corners. The triangles of a round heap can stand somewhat steeper than its edges, most of all at
   *   the tip of a patch, which is no error.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieResult<IPrepared, IAutoMovieGeometryError, IPrepared> {
    return prepareSurfaceLayer(props);
  }
}
