import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanToolWork,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanToolWork } from "./HumanToolWork";
import type { IToolWork } from "./IToolWork";

/*
 * The `cycle` of `the tool planner`, built from what that plan prepared.
 */
export namespace useToolCycle {
  /*
   * The alternatives of `PlanCycle`'s site.
   */
  export type PlanCycle = "grip" | "rotation";

  /*
   * The alternatives of `PlanTurn`'s site.
   */
  export type PlanTurn = "grip" | "rotation";

  /*
   * What `the tool planner` prepared for its `cycle`.
   */
  export interface IPrepared {
    /*
     * The `kind` `the tool planner` prepared.
     */
    kind: IAutoMovieMotionHumanToolWork.Kind;

    /*
     * The `turn` `the tool planner` prepared.
     */
    turn:
      | ((degrees: number) => Pick<IToolWork, PlanTurn>)
      | undefined;

    /*
     * The `pose` `the tool planner` prepared.
     */
    pose: IToolWork;

    /*
     * The body's forearm length, metres.
     */
    m: Pick<IAutoMovieMotionHumanBody["measure"], "forearm">;

    /*
     * The `work` `the tool planner` prepared.
     */
    work: HumanToolWork.IWork;

    /*
     * The `forward` `the tool planner` prepared.
     */
    forward: IAutoMovieVector3;

    /*
     * The `left` `the tool planner` prepared.
     */
    left: IAutoMovieVector3;
  }
}
