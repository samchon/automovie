import type { IAutoMovieVector3 } from "../primitive/IAutoMovieVector3";

/**
 * One rigid module that is drawn from rings stacked along an axis, such as a segment of
 * a figure of simple parts. Places are metres in the frame at rest of the whole body.
 */
export interface IAutoMovieRingModule {
  /** The bone, any joint of a body, whose segment this module is. */
  bone: string;

  /**
   * The normal of the planes of the rings, of any length but zero. A ring whose own
   * plane leans keeps its points, and this stays the axis of the module.
   */
  axis: IAutoMovieVector3;

  /**
   * The direction in which the breadth of the rings is measured, or null where the
   * depth is measured forward.
   */
  breadth: IAutoMovieVector3 | null;

  /** The rings, first to last along the axis. */
  rings: IAutoMovieRingModule.IRing[];

  /** The point that closes the last ring, or null for a flat end. */
  pole: IAutoMovieVector3 | null;

  /** The point that closes the first ring. Omitted, the base is flat. */
  basePole?: IAutoMovieVector3;
}

/** Named shapes of `IAutoMovieRingModule`. */
export namespace IAutoMovieRingModule {
  /** One ring of a module. */
  export interface IRing {
    /** Centre, metres. */
    centre: IAutoMovieVector3;

    /**
     * Half of the measure along the first axis in the plane of the ring, metres. For
     * a ring that leans it is that of the module, projected into its plane.
     */
    depth: number;

    /** Half of the measure along the second axis in the plane, metres. */
    breadth: number;

    /** The points, counter clockwise about the axis of the module, metres. */
    points: IAutoMovieVector3[];
  }
}
