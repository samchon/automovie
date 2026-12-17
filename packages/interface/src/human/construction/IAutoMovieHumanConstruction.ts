import type { IAutoMovieHumanConicLoft } from "../lofting/IAutoMovieHumanConicLoft";

/** Original section families and the generated surfaces consumed by skin and capture. */
export namespace IAutoMovieHumanConstruction {
  /** Distance from each family's first station to its connection rail, in millimetres. */
  export interface IRailMm {
    arm: number;
    leg: number;
    breast: number;
  }

  /** One generated surface in the construction's rest frame. */
  export interface IPiece {
    /** Stable part name used for material and bone registration. */
    name: string;

    /** Flat XYZ in metres. Retain the generating frame until explicit registration. */
    positions: number[];

    /** Triangle corners in counter-clockwise order seen from outside. */
    indices: number[];

    /** One entry per refused source, seam or tessellation. */
    diagnostics: string[];
  }

  /** One authored family in the figure. */
  export interface IMember {
    /** The authored definition. */
    family: IAutoMovieHumanConicLoft.IFamily;

    /** Present a second time as its twin across the median plane `z = 0`. */
    mirrored: boolean;

    /**
     * How far a loose family is carried before its first knot and past its
     * last, mm. There its fields continue as the straight end tangents of their
     * natural cubics, so a digit reaches into the hand or the foot. The overlap
     * is not a join. Absent, no reach.
     */
    reach?: [number, number];
  }
}
