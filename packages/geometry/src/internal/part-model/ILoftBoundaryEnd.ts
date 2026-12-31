import type {
  IAutoMovieOrientedPlane,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILoftTangents } from "./ILoftTangents";

/**
 * Evaluated geometric data of one labelled loft end ring in its owning link frame.
 *
 * Places in the link have the scale and the reflection of the part. Stations and the lengths along
 * them stay those of the stated loft.
 */
export interface ILoftBoundaryEnd {
  /** End station coordinate along the loft axis in metres of the stated loft. */
  readonly station: number;

  /** Axial length of the loop between its first and last stations in metres of the stated loft. */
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

  /** Phases of all knots of all sections of the loop, where a tangent may change its law. */
  readonly knots: readonly number[];

  /** Enclose both tangents over an interval inside one knot span, `null` where `sample` is. */
  readonly enclose: ((from: number, to: number) => ILoftTangents) | null;

  /** Cubic Bézier controls in link space for an interval inside one knot span. */
  cubic(from: number, to: number): readonly [
    IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3,
  ];

  /** Whether the surface has a finite slope over the stations here, which a strip can change. */
  readonly bendable: boolean;

  /**
   * Evaluate the position and one-sided surface derivatives of the end ring at a curve phase.
   *
   * It is `null` where the axis does not lead across `plane`, as where its origin moves within the
   * plane at the pole of an outline. The ring itself can still be read there.
   */
  readonly sample: ((
    phase: number,
    within?: number,
  ) => {
    readonly point: IAutoMovieVector3;
    readonly ringTangent: IAutoMovieVector3;
    /**
     * Metres for each metre of station, both at the size of the stated loft. An end that is not
     * `bendable` has it for each metre that the section plane advances toward higher stations.
     */
    readonly stationDerivative: IAutoMovieVector3;
    readonly outwardNormal: IAutoMovieVector3;
    readonly degenerateTangent: boolean;
  }) | null;
}
