import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/** A section carried along a way. Give either explicit outlines or a pair of rectangles. */
export type IAutoMovieEnvironmentCarrierSection =
  | IAutoMovieEnvironmentCarrierSection.IOutlined
  | IAutoMovieEnvironmentCarrierSection.IPaired;

export namespace IAutoMovieEnvironmentCarrierSection {
  /** Identity, drawing detail and finish shared by all sections. */
  export interface ICommon {
    /** Id, unique among the cars and sections, and neither `stops` nor `walls`. */
    id: string;

    /**
     * Straight lengths from each point of the path to the next. Absent, the fewest
     * that keep the section on its course.
     *
     * @type uint32
     * @minimum 1
     */
    segments?: number;

    /** Its faces. */
    finish: IAutoMovieEnvironmentFinish;
  }

  /** One or more closed outlines in the frame of the way. */
  export interface IOutlined extends ICommon {
    /**
     * Points in order around each outline, in metres along the way's local X and Y.
     *
     * @minItems 1
     */
    outlines: readonly (readonly IAutoMovieVector2[])[];
    pair?: never;
  }

  /** Two rectangular members side by side in the frame of the way. */
  export interface IPaired extends ICommon {
    /** Their dimensions. The compiled outlines run from negative to positive X. */
    pair: IPair;
    outlines?: never;
  }

  /** Two equal rectangles centred at opposite halves of the gauge, with tops at Y = 0. */
  export interface IPair {
    /**
     * Centre-to-centre distance along X, metres. Must exceed `width`.
     *
     * @exclusiveMinimum 0
     */
    readonly gauge: number;

    /**
     * Width of each rectangle along X, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /**
     * Height of each rectangle toward negative Y, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly height: number;
  }
}
