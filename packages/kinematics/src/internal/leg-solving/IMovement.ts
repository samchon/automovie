import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedMass,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { IKeptGap } from "../edge-passing/IKeptGap";
import type { IAddedLayer } from "../frame-adding/IAddedLayer";
import type { IMovedFrame } from "../frame-adding/IMovedFrame";
import type { ILocked } from "../joint-keeping/ILocked";
import type { IOutside } from "../outside-influence/IOutside";
import type { ILaidRun } from "../piece-joining/ILaidRun";
import type { IMadeMovement } from "./IMadeMovement";
import type { IPasses } from "./IPasses";
import type { IRest } from "./IRest";

/** The movement of all bodies as far as it is worked out. */
export interface IMovement {
  /**
   * One entry for each body over its whole time: what its bases state, what runs at a rate and what
   * was laid between its targets. A root has curves here when a base states it or its mass moves
   * it.
   */
  readonly stated: readonly IAutoMovieResolvedPieces[];

  /**
   * Times in which a root follows its curves in `stated` although no base states them:
   * those of its mass, or of the way between its targets.
   */
  readonly led: readonly IMovement.ILed[];

  /**
   * Where a way between targets takes over a coordinate that rolling has moved until then. Its
   * curve in `stated` begins at the value that is there. Of a root `led` tells it.
   */
  readonly taken: readonly IMovement.ITaken[];

  /**
   * What additions and the draws of manners lay over `stated`. They are never written into it, so
   * none counts twice.
   */
  readonly added: IAddedLayer;

  /**
   * What was solved, as differences from the movement without it, additions included. They add up in
   * their order. What lifts a frame over an edge comes before the spans of its step, and no two spans
   * of one step share a coordinate at one time. An entry has either a root or coordinates.
   */
  readonly corrections: readonly IMovement.ICorrection[];

  /**
   * What was solved so that frames are where additions want them, as differences from everything
   * above. The mass was moved without it.
   */
  readonly raised: readonly IAutoMovieResolvedPieces[];

  /** The frames that additions move, with where they want them, as far as the steps have come. */
  readonly moved: readonly IMovedFrame[];

  /** The movements of the common masses. */
  readonly masses: readonly IMovement.IMass[];

  /** What moved by itself so far, in the order in which it was run. Its roots and joints lie in `pieces`. */
  readonly runs: readonly ILaidRun[];

  /** What influences and loose things do to the bodies, as far as it is known. */
  readonly outside: IOutside;

  /**
   * The movement as it is played, with a place for each root at every second. The entries
   * of one body follow each other, a new one where its holder changes.
   */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /**
   * Pairs of links that came too near each other in a step, with the gaps that they are asked to keep.
   * Ways around them lie among `corrections`. Absent, no step has looked yet.
   */
  readonly gaps?: readonly IKeptGap[];

  /**
   * Where contacts have come to rest and which turn their sites have taken, by the `addressKey` of their
   * relation. Absent as long as the steps still work on it.
   */
  readonly rests?: ReadonlyMap<string, IRest>;

  /**
   * Metres by which contacts go into matter that gives way, by the `addressKey` of their relation. Absent
   * as long as the steps still work on it.
   */
  readonly sunk?: ReadonlyMap<string, number>;

  /**
   * What is wrong with what rolls in `pieces`, and which joints were compared with their law or border at
   * single seconds alone. It is told for the movement that is played.
   */
  readonly slips: readonly IPasses.IFinding[];

  /**
   * The parts from which this movement, or one that it goes back to, was put
   * together. The next one keeps what is still the same. Absent, all of it is
   * laid.
   */
  readonly made?: IMadeMovement;

  /** Cached locked-joint values read from `pieces`. */
  readonly locks?: readonly ILocked[];

  /** Finished pieces from earlier legs up to `timed.begin`, preserved verbatim across leg boundaries. */
  readonly resumed?: readonly IAutoMovieResolvedPieces[];
}
export namespace IMovement {
  /** A solved difference that a later approach can inherit where it fades. */
  export interface ICorrection extends IAutoMovieResolvedPieces {
    /** Last solved second before a return to the base. Absent when no return was joined. */
    readonly fadeFrom?: number;
  }

  /** A moving mass needs the relations that bear it, including shared holds, only outside flight. */
  export type IMass = IAutoMovieResolvedMass & (
    | { readonly load: null }
    | { readonly bearing: Int32Array }
  ) & {
    /** Whether the root goes as this mass does. Absent, something else leads the root. */
    readonly leads?: boolean;
  };

  /** A time in which the root of one body follows its own curves. */
  export interface ILed {
    /** Number of the body. */
    readonly body: number;

    /** Its seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /** Set where its curves lie in the axes of the link that bears the root then. Absent, they lie in the world. */
    readonly in?: "bearer";
  }

  /** A coordinate that something else leads from a second on. */
  export interface ITaken {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate. */
    readonly coordinate: number;

    /** The second. */
    readonly second: number;
  }
}
