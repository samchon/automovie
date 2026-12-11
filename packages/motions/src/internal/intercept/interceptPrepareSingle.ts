import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanIntercept } from "../../authoring/AutoMovieMotionHumanIntercept";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Receive an anchored launch with one hand at an authored flight second.
 */
export function interceptPrepareSingle(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.ISingle,
): IAutoMovieResult<IAutoMovieMotionHumanIntercept.IPreparedSingle, IAutoMovieMotionError, null> {
  const { partner, ball, hand, intercept, anticipation, recovery }: IAutoMovieMotionHumanIntercept.ISingle = props;
  const carried: boolean = context.carrier !== undefined;
  if (!carried) {
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
  }
  AutoMovieMotionHumanEntry.free(context, { side: hand, axis: "hand" });
  const positive = admitHumanNumericRange("intercept", intercept, {
    kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum",
  });
  if (!positive.success) return positive;
  const anchor = context.action(partner);
  if (!anchor.success) return anchor;
  const source: IAutoMovieMotionHumanPlacedAction = anchor.value;
  const launches: readonly IAutoMovieMotionPropLaunch[] =
    source.motion.launches.filter(({ prop }) => prop === ball);
  const [launch] = launches;
  if (launches.length !== 1 || launch === undefined)
    return refuseHumanMotion({
      kind: "participant",
      axis: "partner",
      value: partner,
      reason: `the anchored action must publish one launch of ${ball}`,
      fix: "name the action that releases the ball",
    });
  const released: number = source.offset + launch.time;
  if (released < source.entryTime || released > source.end)
    return refuseHumanMotion({
      kind: "reach",
      axis: "partner",
      value: partner,
      reason: "the source playing's release lies outside its placed span",
      fix: "keep the release within the source playing's cut",
    });
  const minimum: number = context.offset - released + anticipation;
  const placed = admitHumanNumericRange("intercept", intercept, {
    kind: "range", minimum, maximum: null, unit: "s",
  });
  if (!placed.success) return placed;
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
  const meeting = AutoMovieMotionHumanIntercept.solve(supported, {
      prop: ball,
      sides: [hand],
      anchor: partner,
      reachAxis: "partner",
      start: Math.max(0, released - context.offset),
      end: closure,
      time: closure,
    });
  if (!meeting.success) return meeting;
  const caught: ReturnType<typeof AutoMovieMotionHumanIntercept.take> = AutoMovieMotionHumanIntercept.take(supported, {
      phases,
      prop: ball,
      sides: [hand],
      meeting: meeting.value,
      start: "approach",
      time: "contact",
  });
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(anchor.warnings ?? []),
    ...(meeting.warnings ?? []),
    ...(caught.warnings ?? []),
  ];
  const findings: { warnings?: typeof warnings } = warnings.length === 0 ? {} : { warnings };
  return caught.success
    ? { success: true, value: { phases, base, part: caught.value }, ...findings }
    : { ...caught, ...findings };
}
