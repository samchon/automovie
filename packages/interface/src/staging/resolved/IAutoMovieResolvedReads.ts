import type { IAutoMovieDirections } from "../term/IAutoMovieDirections";
import type { IAutoMovieResolvedPart } from "./IAutoMovieResolvedPart";

/**
 * What each statement of a staging depends on, and what depends on each joint.
 *
 * It holds for every pose and every second, because it follows from the names
 * and the joints alone.
 */
export interface IAutoMovieResolvedReads {
  /**
   * Number of the root of each body in one row of all roots and coordinates, and behind them how many
   * there are. The coordinates of a body follow its root.
   */
  readonly roots: Int32Array;

  /** What each statement reads, in the order of the staging. */
  readonly statements: readonly IAutoMovieResolvedReads.IStatement[];

  /** What reads each body, in the order of the bodies. */
  readonly bodies: readonly IAutoMovieResolvedReads.IBody[];

  /** What the rigs tie together without a statement, body by body. */
  readonly ties: readonly IAutoMovieResolvedReads.ITie[];
}
export namespace IAutoMovieResolvedReads {
  /** Coordinates of one rig that cannot be told apart. */
  export interface ITie {
    /**
     * What ties them: a coupling, a range that another coordinate narrows, the three coordinates of a ball,
     * or a surface that lies on another one.
     */
    readonly by: "coupling" | "range" | "ball" | "surface";

    /** The coordinates of the tie, including those that have a single value. */
    readonly reads: Int32Array;

    /** Their numbers in the row of {@link IAutoMovieResolvedReads.roots}, without those of a single value. */
    readonly unknowns: Int32Array;

    /** Whether all of them have to move when one of them does. */
    readonly moves: boolean;
  }

  /** Everything whose change can change what one statement compares. */
  export interface IStatement {
    /** Numbers of {@link unknowns} in the row of {@link IAutoMovieResolvedReads.roots}, rising. */
    readonly reads: Int32Array;

    /** Numbers of {@link may} in that row, rising. */
    readonly moves: Int32Array;

    /** Links at which its frames end. */
    readonly ends: readonly IEnd[];

    /** Whether it also reads a place or an axis of the world. */
    readonly world: boolean;

    /** Roots and coordinates, one entry for each body that it reads. */
    readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];

    /**
     * The roots and coordinates that it lets move for itself. A target on another
     * body is read and does not move for it.
     */
    readonly may: readonly IAutoMovieResolvedPart.IUnknown[];

    /**
     * Numbers of the bodies whose movement it states, moves or pushes, rising. A body that
     * it only reads is not among them, nor is a fixed one that only bears another.
     */
    readonly changes: Int32Array;

    /** Values that have to be known from another moment first. */
    readonly values: readonly IValue[];

    /** Numbers of other statements that it reads by name. */
    readonly statements: Int32Array;

    /** Numbers of the bodies whose loose parts it reads. */
    readonly loose: Int32Array;

    /** Numbers of the bodies whose mass it reads. */
    readonly masses: Int32Array;

    /** Numbers of the bodies of which it reads what they carry. */
    readonly carried: Int32Array;
  }

  /** A link that a frame of the statement is fixed to. */
  export interface IEnd {
    /** Number of the body. */
    readonly body: number;

    /** Number of the link. */
    readonly link: number;

    /** Whether it belongs to the target, and not to what goes there. */
    readonly target: boolean;
  }

  /** A value that another moment decides. */
  export interface IValue {
    /** Number of the moment. */
    readonly moment: number;

    /** What is kept from it. */
    readonly of: IKeptFrame | IKeptDirection;
  }

  /** A frame that stays where it was. */
  export interface IKeptFrame {
    /** The variant. */
    readonly type: "frame";

    /** Number of the frame among those of the statement. */
    readonly frame: number;
  }

  /** A direction that keeps the value it had. */
  export interface IKeptDirection {
    /** The variant. */
    readonly type: "direction";

    /** The direction. */
    readonly direction: keyof IAutoMovieDirections;
  }

  /** The readers of one body. */
  export interface IBody {
    /** Numbers of the statements that read its root, rising. */
    readonly root: Int32Array;

    /** Numbers of the statements that read each coordinate, rising. */
    readonly coordinates: readonly Int32Array[];
  }
}
