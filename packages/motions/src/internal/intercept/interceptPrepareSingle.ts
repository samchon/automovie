import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanIntercept, IAutoMovieMotionHumanPlacedAction, IAutoMovieMotionPropLaunch, IAutoMovieMotionHumanPhases, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

import { AutoMovieMotionHumanIntercept } from "../../authoring/AutoMovieMotionHumanIntercept";

/**
 * Receive an anchored launch with one hand at an authored flight second.
 */
export function interceptPrepareSingle(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.ISingle,
): IAutoMovieMotionHumanIntercept.IPreparedSingle {
  const { partner, ball, hand, intercept, anticipation, recovery }: IAutoMovieMotionHumanIntercept.ISingle = props;
  const carried: boolean = context.carrier !== undefined;
  if (!carried) {
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
  }
  AutoMovieMotionHumanEntry.free(context, { side: hand, axis: "hand" });
  AutoMovieMotionHumanRefusal.Bound.above("intercept", intercept, 0, "s");
  const source: IAutoMovieMotionHumanPlacedAction = context.action(partner);
  const launches: readonly IAutoMovieMotionPropLaunch[] =
    source.motion.launches.filter(({ prop }) => prop === ball);
  const [launch] = launches;
  if (launches.length !== 1 || launch === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: partner,
      reason: `the anchored action must publish one launch of ${ball}`,
      fix: "name the action that releases the ball",
    });
  const released: number = source.offset + launch.time;
  if (released < source.entryTime || released > source.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "partner",
      value: partner,
      reason: "the source playing's release lies outside its placed span",
      fix: "keep the release within the source playing's cut",
    });
  const minimum: number = context.offset - released + anticipation;
  AutoMovieMotionHumanRefusal.Bound.least(
    "intercept",
    intercept,
    minimum,
    "s",
  );
  const prepare: number = intercept - minimum;
  const contact: number = prepare + anticipation;
  const phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "prepare" | "contact" | "end"> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        {
          name: "approach",
          length: { type: "at", time: prepare },
          event: false,
        },
        { name: "prepare", length: { type: "at", time: contact } },
        { name: "contact", length: recovery, fixed: true },
      ],
    },
  );
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const supported: IAutoMovieMotionHumanActionContext = carried
    ? context
    : AutoMovieMotionHumanAuthoring.over(context, [base]);
  const closure: number = phases.time("contact");
  const meeting: IAutoMovieMotionHumanIntercept.IIntercept =
    AutoMovieMotionHumanIntercept.solve(supported, {
      prop: ball,
      sides: [hand],
      anchor: partner,
      reachAxis: "partner",
      start: Math.max(0, released - context.offset),
      end: closure,
      time: closure,
    });
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanIntercept.take(supported, {
      phases,
      prop: ball,
      sides: [hand],
      meeting,
      start: "approach",
      time: "contact",
    });
  return { phases, base, part };
}
