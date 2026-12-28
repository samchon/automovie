import type {
  IAutoMovieOrientedPlane,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Evaluated geometric data of one labelled loft end ring in its owning link frame. */
export interface ILoftBoundaryEnd {
  /** End station coordinate along the loft axis in metres. */
  readonly station: number;

  /** Total axial length of the loop between its first and last stations in metres. */
  readonly axialSpan: number;

  /** Oriented section plane at `station` in the shared link frame. */
  readonly plane: IAutoMovieOrientedPlane;

  /** Unit vector pointing strictly outward from this part across `plane` in the shared link frame. */
  readonly outwardAxis: IAutoMovieVector3;

  /** Whether this boundary loop is a hole (internal bore/channel). */
  readonly hole: boolean;

  /** Number of hole loops on this loft that reach `station`. */
  readonly holeCountAtEnd: number;

  /** Number of outer loops on this loft that reach `station`. */
  readonly outerCountAtEnd: number;

  /** Signed 2D area sign (`+1` or `-1`) of the end loop in `plane`. */
  readonly turn: 1 | -1;

  /** Ordered knots/marks of the end section around the ring. */
  readonly marks: readonly {
    readonly mark: string | undefined;
    readonly corner: boolean;
    readonly phase: number;
    readonly point: IAutoMovieVector3;
  }[];

  /** The point of the end ring at a curve phase, read on the piece of the curve that `within` lies on. */
  point(phase: number, within?: number): IAutoMovieVector3;

  /** Cubic Bézier controls in link space for an interval inside one knot span. */
  cubic(from: number, to: number): readonly [
    IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3,
  ];

  /** Evaluate the position and one-sided surface derivatives of the end ring at a curve phase. */
  sample(
    phase: number,
    within?: number,
  ): {
    readonly point: IAutoMovieVector3;
    readonly ringTangent: IAutoMovieVector3;
    readonly stationDerivative: IAutoMovieVector3;
    readonly outwardNormal: IAutoMovieVector3;
    readonly degenerateTangent: boolean;
  };
}
