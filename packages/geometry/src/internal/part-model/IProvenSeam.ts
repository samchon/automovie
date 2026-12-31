import type {
  IAutoMovieConstructionLoft,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";

/** A seam whose two rings are proven to meet, with what it asks of the drawing on both sides. */
export interface IProvenSeam {
  /** Where the seam is declared. */
  readonly path: readonly (string | number)[];

  readonly ends: readonly [IProvenSeam.IEnd, IProvenSeam.IEnd];
}

export namespace IProvenSeam {
  /** One side of a seam. */
  export interface IEnd {
    readonly boundary: IAutoMovieGeometryPartCompiled.IBoundary;

    /** The loft that draws the part of this side. */
    readonly loft: IAutoMovieConstructionLoft;

    /** Station of the ring in metres. */
    readonly station: number;

    /** Phases of this ring at which a span between two marks starts. Each stays a corner. */
    readonly starts: readonly number[];

    /** Phases of this ring between them at which the seam was measured. */
    readonly between: readonly number[];

    /** The phase of the other ring that lies on a phase of this one. */
    readonly meet: (phase: number) => number;

    /**
     * The place of the other ring in the stated loft of this part, for the side that is drawn
     * onto it across the distance which the seam allows. Absent, this side keeps its own ring.
     */
    readonly onto?: (phase: number) => IAutoMovieVector3;

    /**
     * What its slope across the section must change by, in metres for each metre of station,
     * to meet the seam. Absent, it keeps its own.
     */
    readonly bend?: (phase: number) => IAutoMovieVector2;
  }
}
