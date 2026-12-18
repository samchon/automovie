import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanOperate,
} from "@automovie/interface";

import { strikeTarget } from "../striking-actions/strikeTarget";
import { OPERATE } from "./OPERATE";
import { bindHumanOperateBalance } from "./bindHumanOperateBalance";
import { declareHumanMechanism } from "./declareHumanMechanism";
import type { IHumanMechanism } from "./IHumanMechanism";
import { declareHumanOperateClock } from "./declareHumanOperateClock";
import { prepareHumanInsertion } from "./prepareHumanInsertion";

/** Work a mechanism with one hand, or insert the prop the hand holds. */
export function prepareHumanOperation(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
): ReturnType<typeof OPERATE> {
  const { kind, hand: side = "right", manner, balance }: IAutoMovieMotionHumanOperate.IParams =
    context.params;
  if (kind.kind === "insert") return prepareHumanInsertion(context, kind);
  const { surface, mechanism }: IHumanMechanism = declareHumanMechanism(kind);
  const target: IAutoMovieMotionFrameTarget = strikeTarget(kind.at);
  const effector: IAutoMovieMotionHumanEffectorHand = {
    type: "hand",
    side,
    surface,
  };
  const aimedTarget =
    kind.kind === "button"
      ? 0
      : { type: "grip" as const, target, side, mechanism: mechanism.type };
  return OPERATE(context, {
    timing: declareHumanOperateClock({
      reach: { type: "effector", limb: `${side}Arm`, side, target, effector },
      target: aimedTarget,
      grip: kind.kind !== "button",
      stroke: {
        type: "operation",
        operation: {
          type: "gripDrive",
          props: {
            target,
            effector,
            mechanism,
            time: "start",
            holdEnd: "end",
          },
        },
      },
      manner,
    }),
    groups: [
      [
        {
          type: "gripDrive",
          props: {
            target,
            effector,
            mechanism,
            time: "ready",
            driveStart: "strokeStart",
            holdEnd: "strokeEnd",
            release: "relax",
            end: "end",
          },
        },
      ],
    ],
    ...bindHumanOperateBalance(balance),
  });
}
