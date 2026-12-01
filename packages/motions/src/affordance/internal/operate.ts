import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanOperate,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { operateState } from "./operateState";
import { HUMAN_OPERATE_PACE } from "../../compose/internal/HUMAN_OPERATE_PACE";
import { HUMAN_OPERATE_REACH } from "../../compose/internal/HUMAN_OPERATE_REACH";
import { HUMAN_OPERATE_STOOP } from "../../compose/internal/HUMAN_OPERATE_STOOP";
import { HUMAN_OPERATE_UPRIGHT } from "../../compose/internal/HUMAN_OPERATE_UPRIGHT";
import { HUMAN_OPERATE_WIDTH } from "../../compose/internal/HUMAN_OPERATE_WIDTH";
import { humanOperateBalance } from "../../compose/internal/humanOperateBalance";

/* Register the shared mechanism operation with the stock cuts. */
export namespace operate {
  export const name: AutoMovieMotionHumanActionName = "operate";
  export const balance: IAutoMovieMotionHumanBalance =
    humanOperateBalance;
  export const overlay: boolean = true;

  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    stand: [
      {
        window: { start: "relax", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    walk: [
      {
        window: { start: "relax", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
  };

  export const PACE: typeof HUMAN_OPERATE_PACE = HUMAN_OPERATE_PACE;
  export const REACH: number = HUMAN_OPERATE_REACH;
  export const UPRIGHT: number = HUMAN_OPERATE_UPRIGHT;
  export const STOOP: number = HUMAN_OPERATE_STOOP;
  export const WIDTH: typeof HUMAN_OPERATE_WIDTH =
    HUMAN_OPERATE_WIDTH;
  export const state: typeof operateState.at =
    operateState.at;

  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanGrip.operate(context, context.params);
  }
}
