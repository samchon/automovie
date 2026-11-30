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
import { motionHumanOperate } from "../../compose/internal/motionHumanOperate";

/* Register the shared mechanism operation with the stock cuts. */
export namespace operate {
  export const name: AutoMovieMotionHumanActionName = "operate";
  export const balance: IAutoMovieMotionHumanBalance =
    motionHumanOperate.balance;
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

  export const PACE: typeof motionHumanOperate.PACE = motionHumanOperate.PACE;
  export const REACH: number = motionHumanOperate.REACH;
  export const UPRIGHT: number = motionHumanOperate.UPRIGHT;
  export const STOOP: number = motionHumanOperate.STOOP;
  export const WIDTH: typeof motionHumanOperate.WIDTH =
    motionHumanOperate.WIDTH;
  export const state: typeof motionHumanOperate.state =
    motionHumanOperate.state;

  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanGrip.operate(context, context.params);
  }
}
