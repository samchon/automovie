import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IRollingPlan } from "../contact-resting/IRollingPlan";
import type { ILaidRoot } from "../root-carrying/ILaidRoot";
import type { IRootSection } from "../root-carrying/IRootSection";
import type { IPasses } from "./IPasses";

/**
 * The parts from which a movement was put together, each with what it was made
 * from.
 *
 * The next movement lays only what is made from something else, what hangs on
 * that, and only in the time in which it differs. It says by itself what it
 * belongs to, so a movement that has nothing to do with it takes none of it.
 */
export interface IMadeMovement {
  /** What of the staging and of its seconds every part hangs on. */
  readonly of: readonly unknown[];

  /** The joints. */
  readonly joints: IMadeMovement.IParts;

  /** Curves changed by a joint stop, before braking, by body and coordinate. */
  readonly beforeStops?: ReadonlyMap<number, ReadonlyMap<number, IAutoMovieStagedCurve>>;

  /** Led-joint inputs, outputs and stop records from the previous movement, by body. */
  readonly led?: ReadonlyMap<number, readonly IMadeMovement.ILedJoints[]>;

  /**
   * Time in which a swing at its border was compared with its curves at single seconds alone, by body and
   * the first coordinate of the swing.
   */
  readonly swings?: ReadonlyMap<number, ReadonlyMap<number, IAutoMovieMotionInterval>>;

  /** The roots, without what was solved for them. */
  readonly carried: IMadeMovement.ICarried;

  /** The same with what was solved for the roots and what runs have moved. */
  readonly rooted: IMadeMovement.IParts;

  /** The same with one place at each change of a holder. */
  readonly kept: IMadeMovement.IKept;

  /** The same with the runs over the seams. */
  readonly laid: IMadeMovement.IParts;

  /** The same with what follows from rolling. */
  readonly rolled: IMadeMovement.IRolled;
}
export namespace IMadeMovement {
  /** The curves of each body, by its number. */
  export type IParts = ReadonlyMap<number, IPart>;

  /** The curves of a body that reads no other one. */
  export interface IPart {
    /** What they are made from. */
    readonly from: readonly unknown[];

    /** Its entries in order of time. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];
  }

  /** Pre-settle inputs and post-settle outputs of `keepLed` for one piece of a body. */
  export interface ILedJoints {
    readonly interval: IAutoMovieMotionInterval;
    readonly before: IAutoMovieResolvedPieces;
    readonly after: IAutoMovieResolvedPieces;
    readonly stopped: ReadonlyMap<number, IAutoMovieStagedCurve>;

    /** Time in which the law of a coordinate was compared with its curve at single seconds alone. */
    readonly unproved?: ReadonlyMap<number, IAutoMovieMotionInterval>;
  }

  /** A movement in which each root has its place. */
  export interface ICarried {
    /** The movement of the joints, one entry for each body. */
    readonly given: readonly IAutoMovieResolvedPieces[];

    /** What was found for each section. */
    readonly sections: readonly ISection[];

    /** The entries of one body follow each other, a new one for each holder. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];
  }

  /** The curves of a root in one section. */
  export interface ISection {
    /** The section. */
    readonly section: IRootSection;

    /** Its curves in the axes of the holder. */
    readonly root: ILaidRoot;

    /** What was told while they were found. */
    readonly told: readonly Parameters<IPasses["tell"]>[];

    /** Whether these root curves were restored verbatim from resumed post-correction pieces. */
    readonly resumed?: boolean;
  }

  /** A movement in which a body has one place where its holder changes. */
  export interface IKept {
    /** The movement before. */
    readonly given: readonly IAutoMovieResolvedPieces[];

    /** What gives the root its place in each entry, or `null` for a part of one. */
    readonly sections: readonly (IRootSection | null)[];

    /** Internal root-section transitions strictly inside each entry, in rising order. */
    readonly inner?: readonly (readonly IRootSection[])[];

    /** The movement, each entry at the number that it had before. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];
  }

  /** A movement in which everything that rolls does so. */
  export interface IRolled {
    /** The movement before. */
    readonly given: readonly IAutoMovieResolvedPieces[];

    /** What was laid, one after the other. */
    readonly layers: readonly ILayer[];

    /** The movement. The same array when nothing rolls. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** What is wrong with it, to be told once for the movement that is played. */
    readonly findings: readonly IPasses.IFinding[];
  }

  /** What rolling has given to one body. */
  export interface ILayer {
    /** What was asked. */
    readonly layer: IRollingPlan.ILayer;

    /** The entries of the body before. */
    readonly below: readonly IAutoMovieResolvedPieces[];

    /** What was added to them. */
    readonly corrections: readonly IAutoMovieResolvedPieces[];

    /** Its entries with that. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** What is wrong with it. */
    readonly findings: readonly IPasses.IFinding[];
  }
}
