import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IDrawnPart } from "./IDrawnPart";

/**
 * What the additions over a movement were written from, so that those over the next movement are
 * written only where it is another one.
 *
 * It counts for the same statements at the same seconds and tolerance.
 */
export interface IWrittenAdditions {
  /** The law of each addition, by number of the statement. */
  readonly laws: readonly (readonly [number, IWrittenAdditions.ILaw])[];

  /** What each manner has drawn, by number of the statement. */
  readonly draws: readonly (readonly [number, IWrittenAdditions.IDraw])[];

  /** The coordinates to which something was added, by body and number. */
  readonly sums: readonly (readonly [string, IWrittenAdditions.ISum])[];

  /** The entries of the movement that have a sum. */
  readonly pairs: readonly IWrittenAdditions.IPair[];
}
export namespace IWrittenAdditions {
  /** The additions together with what they were written from. */
  export interface IAdded extends AutoMovieKinematicsMotionAddition.IAdded {
    readonly written: IWrittenAdditions;
  }

  /** A law with all that scales it. */
  export interface ILaw {
    /** Greatest error at a law of 1. */
    readonly tolerance: number;

    /** Its curve for each delay, or `null` when it adds nothing. */
    readonly curves: readonly (readonly [number, IAutoMovieStagedCurve | null])[];

    /** What was told while it was written. */
    readonly findings: readonly StagedFinding[];
  }

  /** The draws of one manner. */
  export interface IDraw {
    /** The seconds that the movement of its body covers. */
    readonly movement: IAutoMovieMotionInterval | null;

    /** One for each coordinate. */
    readonly parts: readonly IDrawnPart[];

    /** What kept it from being drawn. */
    readonly findings: readonly StagedFinding[];
  }

  /** A law on one coordinate. */
  export interface ITerm {
    /** Number of the addition. */
    readonly statement: number;

    /** The law at a weight of 1. */
    readonly curve: IAutoMovieStagedCurve;

    /** What it is multiplied by. */
    readonly weight: number;
  }

  /** All that is added to one coordinate. */
  export interface ISum {
    /** The curve below. */
    readonly track: IAutoMovieStagedCurve;

    /** The laws. */
    readonly terms: readonly ITerm[];

    /** The draws. */
    readonly drawn: readonly IDrawnPart[];

    /** What each of them adds. */
    readonly parts: readonly AutoMovieKinematicsMotionAddition.IPart[];

    /** All of it together with the curve below. */
    readonly curve: IAutoMovieStagedCurve;
  }

  /** An entry of the movement without and with its additions. */
  export interface IPair {
    readonly below: IAutoMovieResolvedPieces;
    readonly whole: IAutoMovieResolvedPieces;
  }
}
