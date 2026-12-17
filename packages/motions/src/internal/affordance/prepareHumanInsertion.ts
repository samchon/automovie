import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateInsert,
  IAutoMovieMotionHumanRepeatBetween,
} from "@automovie/interface";

import { actWithHolder } from "../prop-custody/actWithHolder";
import { strikeTarget } from "../striking-actions/strikeTarget";
import { OPERATE } from "./OPERATE";
import type { OperatePhase } from "./OperatePhase";
import { bindHumanOperateBalance } from "./bindHumanOperateBalance";
import { declareHumanOperateClock } from "./declareHumanOperateClock";

/**
 * Slide a held prop's tip into a socket along its axis, then draw it back out or
 * leave it home.
 */
export function prepareHumanInsertion(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  insert: IAutoMovieMotionHumanOperateInsert.IMechanism,
): ReturnType<typeof OPERATE> {
  const { hand, manner, balance }: IAutoMovieMotionHumanOperate.IParams =
    context.params;
  const site: string = insert.tip ?? "tip";
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: insert.prop,
    site,
  };
  const socket: IAutoMovieMotionFrameTarget = strikeTarget(insert.into);
  const home: IAutoMovieMotionFrameTarget = {
    type: "within",
    of: socket,
    ...(insert.depth === undefined ? {} : { depth: insert.depth }),
  };
  const mouth: IAutoMovieMotionHumanEffectorGoal = {
    effector,
    target: socket,
    align: "contact",
  };
  const slide: IAutoMovieMotionHumanRepeatBetween = {
    type: "between",
    from: mouth,
    to: { ...mouth, target: home },
  };
  return OPERATE(context, {
    timing: declareHumanOperateClock({
      reach: {
        type: "frames",
        from: { type: "site", entity: insert.prop, site },
        to: socket,
      },
      width: 0.03,
      stroke: {
        type: "operation",
        operation: {
          type: "of",
          props: {
            stroke: slide,
            count: 1,
            start: "start",
            end: "end",
            events: "home",
            speed: 0.4,
          },
        },
        ...(insert.withdraw === true ? {} : { end: "home1" }),
      },
      manner,
    }),
    groups: [insert.withdraw === true ? returning() : leaving()],
    ...bindHumanOperateBalance(balance),
  });

  function returning(): IAutoMovieMotionHumanOperand<OperatePhase | "start" | "end">[] {
    return [
      actWithHolder(insert.prop, hand, (side: AutoMovieHumanSide) => ({
        type: "reachArm",
        props: {
          side,
          stages: [
            { type: "goal", goal: mouth, start: "ready" },
            {
              type: "stroke",
              stroke: slide,
              count: 1,
              start: "strokeStart",
              end: "strokeEnd",
            },
            { type: "goal", goal: mouth, start: "strokeEnd", end: "relax" },
          ],
          back: "end",
        },
      })),
      actWithHolder(insert.prop, hand, (side: AutoMovieHumanSide) => ({
        type: "custodyCarry",
        props: { prop: insert.prop, sides: [side], start: "start", end: "end" },
      })),
    ];
  }

  function leaving(): IAutoMovieMotionHumanOperand<OperatePhase | "start" | "end">[] {
    return [
      actWithHolder(insert.prop, hand, (side: AutoMovieHumanSide) => ({
        type: "custodyPlace",
        props: {
          prop: insert.prop,
          side,
          target: { type: "rest", on: home },
          via: site,
          stages: [
            { type: "goal", goal: mouth, start: "ready", end: "strokeStart" },
          ],
          start: "start",
          time: "strokeEnd",
          holdEnd: "relax",
          end: "end",
        },
      })),
    ];
  }
}
