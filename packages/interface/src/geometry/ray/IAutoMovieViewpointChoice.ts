import type { IAutoMovieMesh } from "../../model/IAutoMovieMesh";
import type { IAutoMovieVector3 } from "../primitive/IAutoMovieVector3";

/** Contracts of a choice of viewpoints that together read a scene's surfaces. */
export namespace IAutoMovieViewpointChoice {
  /** The surfaces, what counts as reading one, and where a viewer can stand. */
  export interface IInput {
    /**
     * Every surface that can be read or can hide another, in one frame, metres.
     * A surface is read from the side its winding faces.
     */
    mesh: Pick<IAutoMovieMesh, "positions" | "indices">;

    /**
     * Ordinals of the triangles that have to be read. Absent, all of them. The
     * others still hide what is behind them.
     */
    triangles?: readonly number[];

    /**
     * Greatest distance between two neighbouring points at which a surface is
     * tested, metres. A part smaller than this can stay unread without a report.
     *
     * @exclusiveMinimum 0
     */
    spacing: number;

    /** Distances at which a surface point counts as read, metres. */
    reach: IReach;

    /**
     * Greatest angle between a surface's normal and the line to the eye at which
     * the surface counts as read, radians.
     *
     * @exclusiveMinimum 0
     * @maximum 1.5707963267948966
     */
    incidence: number;

    /**
     * Angle from the direction of view to the edge of what the view shows,
     * radians. Half a turn shows everything around the eye.
     *
     * @exclusiveMinimum 0
     * @maximum 3.141592653589793
     */
    field: number;

    /**
     * Least distance of an eye from every surface, metres.
     *
     * @minimum 0
     */
    clearance: number;

    /**
     * Number of eyes tried for each view. More of them find fewer views and take
     * proportionally longer.
     *
     * @asType integer
     * @minimum 1
     */
    candidates: number;

    /** Whether a viewer can stand at a point. Absent, everywhere. */
    stands?: (eye: IAutoMovieVector3) => boolean;

    /**
     * Views already decided, such as the arrival through a door. What they read
     * needs no further view.
     */
    given?: readonly IView[];
  }

  /** Nearest and farthest useful distance, metres. */
  export interface IReach {
    /** Nearest distance at which a point is still read, at least zero. */
    minimum: number;

    /** Farthest distance at which a point is still read, above the minimum. */
    maximum: number;
  }

  /** Where an eye stands and which way it looks. */
  export interface IView {
    /** Eye position, metres. */
    position: IAutoMovieVector3;

    /** Unit direction of view. */
    direction: IAutoMovieVector3;
  }

  /** One chosen view. */
  export interface IChosen extends IView {
    /** A point on the line of view at the distance of the surface it was made for. */
    target: IAutoMovieVector3;

    /** Area that no earlier view read, square metres. */
    area: number;
  }

  /** The chosen views and what they leave out. */
  export interface IResult {
    /** Views in the order of their choice, without the given ones. */
    views: IChosen[];

    /** Whole area that had to be read, square metres. */
    area: number;

    /** Area read by the given and the chosen views, square metres. */
    read: number;

    /** Places that no view reads. */
    unread: IUnread[];
  }

  /** A place on a surface that no tried eye reads. */
  export interface IUnread {
    /** Ordinal of its triangle. */
    triangle: number;

    /** The tested point, metres. */
    point: IAutoMovieVector3;

    /** Area this point stands for, square metres. */
    area: number;
  }
}
