import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBowViolinParams,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanInstrumentStroke,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform";
import { admitHumanEntryHeld } from "../action-entry/admitHumanEntryHeld";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { BOW_VIOLIN } from "./BOW_VIOLIN";
import { HUMAN_BOW_LIFT } from "./HUMAN_BOW_LIFT";
import { HUMAN_BOW_TILT } from "./HUMAN_BOW_TILT";
import { HUMAN_BOW_TRAVEL } from "./HUMAN_BOW_TRAVEL";
import type { HumanBowInstant } from "./HumanBowInstant";

/**
 * Stage violin contact, the sounding stroke and aerated recovery.
 *
 * @see https://doi.org/10.3813/AAA.918314
 */
export function prepareHumanBowViolin(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBowViolinParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const {
    bow,
    violin,
    string,
    direction,
  }: IAutoMovieMotionHumanBowViolinParams = context.params;
  const holder: ReturnType<typeof admitHumanEntryHeld> = admitHumanEntryHeld(
    context,
    {
      prop: bow,
      side: "right",
      axis: "bow",
    },
  );
  if (!holder.success) return holder;
  const one: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "bow holders",
    AutoMovieMotionHumanEntry.holding(context, bow).length,
    { kind: "range", minimum: 1, maximum: 1, unit: "hands" },
  );
  if (!one.success) return humanValidationFailure(context, one.errors);
  const requested: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "duration",
    context.params.duration ?? 1,
    { kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "s" },
  );
  if (!requested.success)
    return humanValidationFailure(context, requested.errors);
  const stroke: number = requested.value;
  const fixture: ReturnType<typeof AutoMovieMotionHumanObject.check> = AutoMovieMotionHumanObject.check(
    context,
    { prop: violin, kind: "fixture" },
  );
  if (!fixture.success) {
    return { ...fixture, errors: fixture.errors.map((
      error: IAutoMovieMotionError,
    ): IAutoMovieMotionError =>
      ({ ...error, axis: "violin", path: "violin", source: error.source ?? error })) };
  }
  const frame: IAutoMovieMotionFrameTargetSite & { entity: string } = {
    type: "site",
    entity: violin,
    site: string,
  };
  const course: ReturnType<typeof AutoMovieMotionHumanInstrumentStroke.bowHair> = AutoMovieMotionHumanInstrumentStroke.bowHair(
    context,
    {
      bow,
      string: frame,
      tilt: HUMAN_BOW_TILT[string],
      sounding: -0.4,
      travel: HUMAN_BOW_TRAVEL[direction ?? "down"],
      clearance: 0.035,
    },
  );
  if (!course.success) return withContactWarnings(course, holder, fixture);
  const { ready, contact, approach: travel, path }: AutoMovieMotionHumanInstrumentStroke.IBowHairPlan =
    course.value;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "ready" | "contact" | "lift">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        {
          name: "approach",
          length: {
            type: "aimed",
            reach: travel,
            target: 0.03,
          },
          event: false,
        },
        { name: "ready", length: 0.2, fixed: true },
        { name: "contact", length: stroke, fixed: true },
        { name: "lift", length: { type: "range", range: HUMAN_BOW_LIFT } },
      ],
    });
  if (!clock.success)
    return withContactWarnings(clock, holder, fixture, course);
  const phases: IAutoMovieMotionHumanPhases<HumanBowInstant> = clock.value;
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: bow,
    site: "hairFrog",
  };
  const elbow: IAutoMovieMotionHumanReach.IElbow = { type: "forearmLevel" };
  return withContactWarnings(
    BOW_VIOLIN(context, {
      clocks: [phases],
      operands: [
        {
          type: "custodyCarry",
          props: { prop: bow, sides: ["right"], start: "start", end: "end" },
        },
        {
          type: "reachArm",
          props: {
            side: "right",
            elbow,
            recourse: [],
            stages: [
              {
                type: "goal",
                start: "ready",
                touch: true,
                goal: {
                  effector,
                  target: ready,
                  align: "contact",
                  freedom: { type: "fixed" },
                },
              },
              {
                type: "goal",
                start: "contact",
                touch: true,
                goal: {
                  effector,
                  target: contact,
                  align: "contact",
                  freedom: { type: "fixed" },
                },
              },
            ],
          },
        },
        {
          type: "traceAlong",
          // The sounding share is read only once the bow reaches the string.
          get props(): IAutoMovieMotionHumanPartTraceAlong<HumanBowInstant>["props"] {
            return {
              start: "contact",
              end: "end",
              effector,
              frame,
              path,
              ratios: [0, phases.linear("contact", "end")(phases.time("lift")), 1],
              elbow,
            };
          },
        },
      ],
    }),
    holder,
    fixture,
    course,
    clock,
  );
}
