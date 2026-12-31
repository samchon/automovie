import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieConstructionParallelAxis,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "./IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxisJet } from "./IAutoMovieViewAxisJet";

/** Data and callback contracts shared by the ViewAxis operations. */
export namespace IAutoMovieViewAxis {
  /**
   * Read a section plane along a part's station axis. Values use a
   * world-millimetre origin and orthonormal dimensionless chart axes. Analytic
   * owners can also expose the two frame derivatives in station or in a
   * selected root or angle coordinate.
   */
  export interface IAxis {
    /**
     * Read the section plane at physical station in millimetres. The frame
     * contains a world-millimetre origin and unit u and v axes.
     *
     * @param station Physical station in millimetres.
     * @returns World-millimetre origin and dimensionless chart axes.
     */
    at(station: number): IAutoMovieLoftSectionFrame;

    /**
     * Read the frame and its first two derivatives at the given millimetre
     * station. Omit parameter for station derivatives. A kernel-millimetre root
     * or angle map selects a different derivative coordinate; the owner can
     * return null when the requested derivatives are unavailable.
     */
    jet?(
      station: number,
      parameter?: IAutoMovieConstructionOutlineParameter,
    ): IAutoMovieViewAxisJet.IJet | null;

    /**
     * Read the stations where a drawing should place section planes.
     *
     * A curved axis marks its knots, a jointed axis the ends of its turns.
     * A roll adds its start and end to the underlying marks. Level and parallel
     * axes mark outline knots, coordinate reversals and bends that could hide
     * between chord probes. Marks alone give no error bound for a rotating frame.
     *
     * @param from First drawn station in millimetres.
     * @param to Last drawn station in millimetres, above from.
     * @param deviation Millimetres that the chords of the drawing may miss.
     * @returns Rising stations in millimetres in an array that the caller owns.
     *   Some can lie outside the drawn range.
     */
    marks?(from: number, to: number, deviation: number): number[];

    /**
     * Original authored metre declaration of a parallel axis, when supplied by
     * the parallel-axis factory.
     */
    readonly parallel?: IAutoMovieConstructionParallelAxis;
  }

  /**
   * Authored kernel point of a curved axis, with a strictly increasing station
   * and its world position in millimetres.
   */
  export interface IAxisKnot {
    /** Physical station in millimetres, increasing over the axis knots. */
    station: number;

    /** World [x, y, z] axis position in millimetres at this knot. */
    point: AutoMovieVector3Tuple;
  }

  /**
   * Straight portion of one jointed centreline segment. All distances are in
   * millimetres. Convert segment offset x within [from, to] to path station
   * as start + x − from. Neighbouring turns use the remaining segment
   * distance.
   */
  export interface IRun {
    /**
     * Distance along the source segment to the straight run's first point. The
     * previous turn supplies the setback; the first run starts at zero.
     */
    from: number;

    /**
     * Distance along the source segment to the straight run's last point, after
     * reserving the next turn's setback.
     */
    to: number;

    /** Path station in millimetres at segment offset from. */
    start: number;

    /** Path station in millimetres at segment offset to. */
    end: number;
  }
}
