import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionClock } from "../../../schedule/IAutoMovieMotionClock";
import type { IAutoMovieMotionHumanActionContext } from "../../action/IAutoMovieMotionHumanActionContext";
import type { IAutoMovieHumanLimbGoal } from "../../body/IAutoMovieHumanLimbGoal";
import type { IAutoMovieMotionHumanGrasp } from "../../hand/IAutoMovieMotionHumanGrasp";
import type { IAutoMovieMotionHumanGraspUse } from "../../hand/IAutoMovieMotionHumanGraspUse";
import type { IAutoMovieMotionHumanPosture } from "../../posture/IAutoMovieMotionHumanPosture";

/**
 * A held tool used as the grasp it was taken up by presents it: the act that
 * works with it keeps the hand's rotation the grasp was chosen to hold at the
 * place of use, so it asks the wrist only what the
 * grip was taken for, and a second hand that steadies the tool (a camera's
 * other end) is laid on the tool's other handle where the first hand carries
 * it.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanHeldUse {
  /**
   * The grasp a held tool was taken up by for its use (`pickUp`'s `handle` and
   * `use.line`), which an act that uses it keeps.
   */
  export interface IGrasp {
    /** The handle the tool was taken by. */
    handle: string;

    /** The line its use names (`IAutoMovieMotionHumanGraspUse.IUse.line`). */
    line: IAutoMovieMotionHumanGraspUse.IUse["line"];
  }

  /**
   * What an act states of the held tool it uses: the prop, its working point,
   * the grasp kept and the other hand's handle, each absent when unused.
   */
  export interface IKept {
    /** The held prop's subject id. */
    prop?: string;

    /** The prop's working point, one of its affordance ids. */
    point?: string;

    /** The grasp the prop was taken up by for its use. */
    grasp?: IAutoMovieMotionHumanHeldUse.IGrasp;

    /** The prop's handle the other hand takes. */
    other?: string;
  }

  /**
   * The other hand on a held tool's other handle: its reach, hold and return
   * planned as one trajectory over the span the act's own weight states, from
   * its entry angles to the grasp of that handle where the holding hand's goal
   * puts the tool at each second, so it meets the tool as the tool arrives and
   * leaves it as it goes. The turn about the handle is chosen once, the one the
   * arm reaches best with the tool at its use, and the arm is held to that
   * solution. The act's context and clock,
   * the holding hand and its goal, the tool, the other handle, the tool's pose
   * at its use and the weight.
   */
  export interface ISecondProps {
    /**
     * Borrowed action body, entry and subject/prop resolvers for the assisting
     * hand.
     */
    context: Pick<
      IAutoMovieMotionHumanActionContext,
      "body" | "entry" | "prop" | "offset" | "subject"
    >;
    /** Action-relative clock shared with the primary hand's use. */
    clock: IAutoMovieMotionClock;
    /**
     * Primary holding-hand side; the planned assisting hand is the opposite
     * side.
     */
    side: AutoMovieHumanSide;
    /** Scene subject id of the prop held by the primary hand. */
    prop: string;
    /** Affordance id grasped by the assisting hand. */
    handle: string;
    /**
     * Primary hand's solved use key; its wrist places the tool while the
     * assisting hand's grasp is chosen.
     */
    key: IAutoMovieMotionHumanGrasp.IKey;
    /**
     * Retained synchronous callback for the PRIMARY hand's goal at a displayed
     * posture and action-relative second. This goal places the tool and thus
     * the assisting handle; exceptions propagate during evaluation.
     */
    goal: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ) => IAutoMovieHumanLimbGoal;
    /**
     * Retained synchronous blend-weight callback in action-relative seconds;
     * returns the assisting hand's dimensionless contribution.
     */
    weight: (t: number) => number;
  }
}
