import type { IAutoMovieCompilerNode } from "../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStagingBody } from "./IAutoMovieStagingBody";
import type { IAutoMovieStagingClearance } from "./IAutoMovieStagingClearance";
import type { IAutoMovieStagingStatement } from "./IAutoMovieStagingStatement";
import type { AutoMovieStagingReportPart } from "./report/AutoMovieStagingReportPart";
import type { IAutoMovieInstantReference } from "./term/IAutoMovieInstantReference";
import type { IAutoMovieTolerance } from "./term/IAutoMovieTolerance";

/**
 * What happens between some bodies, as data: which bodies there are and what
 * holds, is wanted and acts on them, and when.
 *
 * A staging says what must be true and, if the author has one, from which base
 * movement to depart as little as possible. It never says how it is solved. It holds no
 * function, and no statement has the name of an act, because an act is a list
 * of statements.
 *
 * The clock starts at 0 seconds. Independent statements may be reordered.
 * Order ranks wishes without a stated rank, selects the first conflicting
 * base and gives the last meeting on a pair precedence. An unseeded choice
 * takes its first eligible group and a binding uses its first matching member.
 * Body order breaks a tie over who yields in a clear meeting. Every value
 * is read by the compiler or named in the report as unread.
 *
 * This form is open to change until the plans that are built on it have been
 * compared. A reader states what it needs and does not build on a detail.
 */
export interface IAutoMovieStaging extends IAutoMovieCompilerNode {
  /** The root's tag. */
  readonly type: "staging";

  /** The bodies, moving or not. The ground is a body whose root never moves. */
  readonly bodies: readonly IAutoMovieStagingBody[];

  /** What holds, is wanted, acts and is judged. */
  readonly statements: readonly IAutoMovieStagingStatement[];

  /**
   * The error that counts as met wherever a statement states no other one. It
   * also decides when two moments are one.
   */
  readonly tolerance: IAutoMovieTolerance;

  /**
   * Acceleration of free fall in world axes, metres per second squared.
   *
   * Ignored by animation preparation, verification and playback; retained only
   * for explicit standalone physical or wave operations.
   */
  readonly gravity: IAutoMovieVector3;

  /**
   * The clearance asked of all bodies. `null` asks for none, and the report
   * then lists the pairs that nobody tested.
   */
  readonly clearance: IAutoMovieStagingClearance | null;

  /**
   * The end of the staging. Absent, it ends with the last moment that a
   * statement names.
   */
  readonly end?: IAutoMovieInstantReference;

  /**
   * What the report shall tell beside its answers. It changes no motion. Absent, nothing
   * more is worked out, and the report says so.
   */
  readonly report?: readonly AutoMovieStagingReportPart[];
}
