import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";
import { planHumanAction } from "../../internal/action-preparation/planHumanAction";
import { planBendStrategy } from "../../everyday/internal/planBendStrategy";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitBasePhaseSupport } from "../../authoring/internal/admitBasePhaseSupport";
import { prepareBasePhasePlan } from "./prepareBasePhasePlan";
import { prepareExternalHumanFrame } from "../../internal/reference-frames/prepareExternalHumanFrame";

/** Fit the chosen lowering and place its deepest pose on the authored clock. */
export function prepareBaseLower<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ILower<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, times, goal, hand = "right", strategy = "auto", brace } = props;
  const start: number = phases.time(times.start);
  const deepest: number = phases.time(times.deepest);
  const end: number = phases.time(times.end);
  if (!(0 <= start && start < deepest && deepest < end && end <= phases.end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: { start, deepest, end },
      reason: "the lowering and return each need positive time",
      fix: "order start, deepest and end within the phases",
    });
  if (brace === hand)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "brace",
      value: brace,
      reason: "the reaching palm cannot bear on its thigh at the same time",
      fix: "choose the other hand for brace or omit it",
    });

  const { left, right }: ReturnType<typeof admitBasePhaseSupport> =
    admitBasePhaseSupport(context, phases.end);
  const target: IAutoMovieVector3 = prepareExternalHumanFrame(context, goal)
    .at(deepest).position;
  const floor: boolean =
    left.kind === "ground" &&
    right.kind === "ground" &&
    Math.abs(target.y - (left.height ?? 0)) <=
      AutoMovieEngineFilmTolerance.SITE &&
    Math.abs(target.y - (right.height ?? 0)) <=
      AutoMovieEngineFilmTolerance.SITE;
  let source: IHumanPlan;
  try {
    source = planHumanAction(
      planBendStrategy(
        {
          ...context,
          params: {
            target: { kind: "point", frame: "world", at: target },
            hand,
            hold: 0,
          },
        },
        strategy === "auto" && floor ? "squat" : strategy,
        target,
        undefined,
        false,
        { brace: brace !== undefined },
      ),
      context,
    );
  } catch (error) {
    if (
      !(error instanceof AutoMovieMotionHumanRefusal) ||
      error.kind !== "reach" ||
      error.axis !== "target"
    )
      throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "goal",
      value: error.value,
      feasible: error.feasible,
      reason: error.reason,
      fix: error.fix,
    });
  }
  const nativeDeepest: number = source.events.find(
    ({ name }): boolean => name === "deepest",
  )!.time;
  return prepareBasePhasePlan(
    { ...source, hands: brace === undefined ? [hand] : [hand, brace] },
    [
      { time: start, source: 0 },
      { time: deepest, source: nativeDeepest },
      { time: end, source: source.end },
    ],
    phases.end,
    [
      { name: "deepest", time: deepest },
      { name: "upright", time: end },
    ],
  );
}
