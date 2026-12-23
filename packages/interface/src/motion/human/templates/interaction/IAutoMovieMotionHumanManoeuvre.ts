import type { IAutoMovieMotionHumanChainCore } from "../../chain/IAutoMovieMotionHumanChainCore";
import type { IAutoMovieMotionHumanFormation } from "./IAutoMovieMotionHumanFormation";
import type { IAutoMovieMotionHumanFormationMember } from "./IAutoMovieMotionHumanFormationMember";

/**
 * A change of formation: a wheel, a column deploying into line, a square, a
 * line opening or closing order, a crowd re-forming.
 *
 * Four choices decide it: how members take the new slots (`assign`), what way
 * each goes (`path`), who steps off when after the word (`order`), and what each
 * rank does on arrival (`arrive`). A drill is a row of those four. Give each
 * member a travel that keeps its part's frame, synced to the word.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanManoeuvre {
  /** The formation the members stand in. */
  from: IAutoMovieMotionHumanFormation;

  /** The formation they form. */
  to: IAutoMovieMotionHumanFormation;

  /** A drill by name, or the four choices directly. */
  rule:
    | IAutoMovieMotionHumanManoeuvre.Row
    | IAutoMovieMotionHumanManoeuvre.IRule;

  /** The word of execution, or any instant the members step off after. */
  on: IAutoMovieMotionHumanChainCore.ISync;

  /** The film second of the word, from which the members' ways are planned. */
  time: number;

  /**
   * The travel: the drill's march or quick time, double time, a walk or a run;
   * `march` when absent.
   */
  gait?: "march" | "double" | "walk" | "run";

  /**
   * A wheel's pivot flank: its left or right file of the front rank, or the
   * front's centre; `left` when absent.
   */
  pivot?: "left" | "right" | "centre";
}

/**
 * The contracts of a drill.
 */
export namespace IAutoMovieMotionHumanManoeuvre {
  /** The drills by name. */
  export type Row =
    | "wheel"
    | "deploy"
    | "ploy"
    | "square"
    | "extend"
    | "close"
    | "face"
    | "free";

  /** The four choices that decide a manoeuvre. */
  export interface IRule {
    /** Keep member order, or the least total distance (Kuhn 1955). */
    assign: "order" | "nearest";

    /**
     * About the pivot, slanting to the new place, by the flank (along the
     * target's front to the member's file, then up into its place), direct, a
     * turn only, or steered round the others.
     */
    path: "arc" | "oblique" | "flank" | "straight" | "inPlace" | "steered";

    /**
     * Who steps off first after the word: all together, the farthest first, the
     * nearest first, or the front rank first.
     */
    order: "together" | "farFirst" | "nearFirst" | "byRank";

    /**
     * What each rank does on arrival: the front, the rear or every rank stands
     * or kneels; stands when absent.
     */
    arrive?: Readonly<
      Partial<Record<"front" | "rear" | "all", "stand" | "kneel">>
    >;
  }

  /** One member's share of a manoeuvre. */
  export interface IPart {
    /** The member's index. */
    member: number;

    /** The frame the member keeps from its old slot to its new one. */
    frame: IAutoMovieMotionHumanFormationMember;

    /** What each rank of the new formation does on arrival; stands when absent. */
    arrive?: IRule["arrive"];
  }
}
