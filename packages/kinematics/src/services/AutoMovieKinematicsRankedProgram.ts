import type { IAutoMovieStagingResult, IAutoMovieWorkObserver } from "@automovie/interface";

import { checkRanks } from "../internal/ranked-program/checkRanks";
import { solveRanks } from "../internal/ranked-program/solveRanks";

/** Find the step that serves wishes in the order of their ranks. */
export namespace AutoMovieKinematicsRankedProgram {
  /** What is asked. */
  export interface IProps {
    /** Number of unknowns. */
    readonly size: number;

    /** The ranks, the strongest first. */
    readonly ranks: readonly IRank[];

    /**
     * Weights of the unknowns for the freedom that all ranks leave: the step with
     * the least weighted squares is taken. Each is above 0.
     */
    readonly weights: Float64Array;

    /** Rows that were at a bound in a nearby solve, or `null` without one. */
    readonly start: readonly Int32Array[] | null;

    /** Greatest number of changes of the rows at a bound. */
    readonly rounds: number;

    /**
     * Optional caller tolerance for proximal softening removal and least-distance progress.
     * Omitted, tight machine-scale limits are used.
     */
    readonly tolerance?: number;
  }

  /**
   * Rows of one rank: `lower <= matrix * x <= upper`.
   *
   * Equal bounds ask for one value. An infinite bound asks for nothing on its
   * side.
   */
  export interface IRank {
    /** Rows of `size` numbers. */
    readonly matrix: Float64Array;

    /** Least value of each row. */
    readonly lower: Float64Array;

    /** Greatest value of each row. */
    readonly upper: Float64Array;

    /** Weight of each row against the others of its rank, or `null` for equal ones. */
    readonly weights: Float64Array | null;
  }

  /** The step that was found. */
  export interface IStep {
    /** The unknowns. */
    readonly step: Float64Array;

    /**
     * By how much each row is outside its bounds, by rank. 0 is met. Negative is
     * below.
     */
    readonly missed: readonly Float64Array[];

    /** Rows at a bound, by rank, to start a nearby solve from. */
    readonly active: readonly Int32Array[];

    /**
     * What each row at a bound costs the ranks below it, by rank and in the
     * order of `active`. It tells which wish stands against which.
     */
    readonly pressures: readonly Float64Array[];

    /** Changes of the rows at a bound that were made. */
    readonly rounds: number;

    /** Whether it settled or used up its rounds. The latter is no solution. */
    readonly stopped: "settled" | "rounds";
  }

  /**
   * Serve each rank as far as all stronger ranks allow.
   *
   * What a rank misses is the least weighted sum of squares that the stronger
   * ranks leave possible. No weaker rank changes it, however large its weight
   * is. Rows that contradict each other share what is missing. Rows that say the
   * same thing do no harm. So there is always one answer and no failure, and
   * `start` changes the number of rounds but never the answer.
   *
   * That holds for rows of any length within a rank, counted by their slope and weight. Lengths
   * that lie far apart cost a second solve.
   *
   * It knows nothing of joints. The unknowns, the rows and their units are those
   * of the caller. Rows whose units differ belong to different ranks or carry
   * weights.
   *
   * The cost grows with the cube of the unknowns that the rows touch, once for
   * the first round and with their square for each further one.
   */
  export function solve(props: IProps, work?: IAutoMovieWorkObserver): IAutoMovieStagingResult<IStep> {
    return checkRanks(props) ?? { success: true, value: solveRanks(props, work) };
  }
}
