import type {
  IAutoMovieModelShapePattern,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What strings lie on, read by two coordinates in which every string is a straight line:
 * X and Y of a flat opening, or the shares along and across the sections of a surface.
 */
export interface INetPanel {
  readonly at: (place: IAutoMovieVector2) => IAutoMovieVector3;
  readonly normal: (place: IAutoMovieVector2) => IAutoMovieVector3;

  /** Coordinates that are whole where the surface bends; none where it is flat. */
  readonly bends: readonly Coordinate[];

  readonly lay: (
    family: IAutoMovieModelShapePattern.IFamily,
  ) => INetPanel.IFamily;
}
export namespace INetPanel {
  export interface IFamily {
    /** The number of the string on which a place lies, whole on each string. */
    readonly number: Coordinate;
    readonly strings: readonly IString[];

    /** Strings that lean on a bent surface are straight from knot to knot. */
    readonly knotted: boolean;
  }

  export interface IString {
    readonly from: IAutoMovieVector2;
    readonly to: IAutoMovieVector2;

    /** Ends where it starts. */
    readonly closed: boolean;
  }
}

/** A coordinate that changes evenly along every straight line. */
type Coordinate = (place: IAutoMovieVector2) => number;
