import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanOperate,
} from "@automovie/interface";

import { strikeTarget } from "../striking-actions/strikeTarget";
import { OPERATE } from "./OPERATE";
import { bindHumanOperateBalance } from "./bindHumanOperateBalance";
import { declareHumanMechanism, type IHumanMechanism } from "./declareHumanMechanism";
import { declareHumanOperateClock } from "./declareHumanOperateClock";
import { prepareHumanInsertion } from "./prepareHumanInsertion";

/** Work a mechanism with one hand, or insert the prop the hand holds. */
export function prepareHumanOperation(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
): ReturnType<typeof OPERATE> {
  const { kind, hand: side = "right", manner, balance }: IAutoMovieMotionHumanOperate.IParams =
    context.params;
  if (kind.kind === "insert") return prepareHumanInsertion(context, kind);
  const { surface, mechanism, width, speed, length }: IHumanMechanism =
    declareHumanMechanism(kind);
  const target: IAutoMovieMotionFrameTarget = strikeTarget(kind.at);
  const effector: IAutoMovieMotionHumanEffectorHand = {
    type: "hand",
    side,
    surface,
  };
  const pace: Pick<IHumanMechanism, "speed"> =
    speed === undefined ? {} : { speed };
  return OPERATE(context, {
    timing: declareHumanOperateClock({
      reach: { type: "effector", limb: `${side}Arm`, side, target, effector },
      width,
      stroke: length ?? {
        type: "operation",
        operation: {
          type: "gripDrive",
          props: {
            target,
            effector,
            mechanism,
            time: "start",
            holdEnd: "end",
            ...pace,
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
            ...pace,
          },
        },
      ],
    ],
    ...bindHumanOperateBalance(balance),
  });
}
