import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieStagingCycle } from "../cycle/IAutoMovieStagingCycle";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";
import type { IAutoMovieStagingBindings } from "./IAutoMovieStagingBindings";
import type { IAutoMovieStagingPhasePose } from "./IAutoMovieStagingPhasePose";
import type { IAutoMovieStagingRun } from "./IAutoMovieStagingRun";
import type { IAutoMovieStagingTracks } from "./IAutoMovieStagingTracks";

/**
 * Statements that belong together under one id, such as those that one builder
 * returns.
 *
 * Its statements mean what they would mean without it, at the same place in the
 * order. Ids inside it belong to it, so the same builder can be used twice. A
 * reference inside the group finds an id of the group first and then one outside.
 * A reference from outside puts the id of the group and a slash before it, such
 * as `first/end`. An id itself has no slash.
 *
 * A group, a pass of a cycle and a group of a choice are one scope each. A
 * leading `../` leaves the scope in which the reference stands before the search
 * begins, and each further one leaves another. So `../end` is the `end` outside,
 * although the group has one of its own. It holds for every id that a statement
 * names. With more of them than there are scopes the id names nothing.
 *
 * A group or a cycle with a `label` is closed to plain names, so statements from elsewhere
 * can stand in it and never meet one of its ids by chance. A reference inside it, however
 * deep, finds an id of it as `@label/end`, in the innermost scope of that label that has
 * the id. A plain name passes by every labelled scope around it, and `../` counts none of
 * them, while `@label/../end` leaves one scope of that label. What stands inside does not
 * take the label over. From outside `first/end` leads into it as into any other. Neither an
 * id nor a label begins with `@`, and a label has no slash.
 *
 * A statement that names something that is not there is left out, and so is what can
 * only be read through it. A finding names each. Everything else is played.
 */
export interface IAutoMovieStagingGroup extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "group";

  /** The statements. */
  readonly statements: readonly IAutoMovieStagingStatement[];

  /** Append a planned end and a keyed wish after the explicit statements. Absent, neither. */
  readonly run?: IAutoMovieStagingRun;

  /**
   * Symmetries through which the group is read, by the body they belong to, such as the one that
   * makes a stroke of the left hand one of the right. Each place, turn, site and coordinate of that
   * body is read as its image. What stands around the group adds its own symmetries behind these.
   * Absent, the group is read as it is stated.
   */
  readonly symmetries?: readonly IAutoMovieStagingCycle.ISymmetry[];

  /** Coordinate tracks on a common clock. Absent, no tracks are added. */
  readonly tracks?: IAutoMovieStagingTracks;

  /** Couplings appended after the explicit statements. Absent, no couplings are added. */
  readonly bindings?: IAutoMovieStagingBindings;

  /** Declarative phase-timed pose recipe lowered before curve laying. Absent, none. */
  readonly phasePose?: IAutoMovieStagingPhasePose;

  /**
   * Moment at which the group is called off, such as the first touch that stops a
   * movement. What is in force ends there, and what would begin later does not
   * happen. A moment that never comes cuts nothing. An event may read the very
   * statements that it cuts, because it reads only what lies before it. An impact at
   * this very moment still meets what was in force just before it. The id is looked up
   * in the group first and then outside, as any other.
   */
  readonly until?: IAutoMovieInstantReference;

  /**
   * Label of the group, by which alone a reference inside it finds the ids of the group.
   * Absent, a reference finds them by their plain names.
   *
   * @minLength 1
   */
  readonly label?: string;
}
