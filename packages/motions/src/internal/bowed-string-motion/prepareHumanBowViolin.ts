import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBowViolinParams,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanInstrumentStroke,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanTrace,
} from "../../authoring";
import { requireHumanObjectCheck } from "../object-affordances/requireHumanObjectCheck";
import { AutoMovieMotionHumanObject } from "../../perform";
import { HUMAN_BOW_LIFT } from "./HUMAN_BOW_LIFT";
import { HUMAN_BOW_TILT } from "./HUMAN_BOW_TILT";
import { HUMAN_BOW_TRAVEL } from "./HUMAN_BOW_TRAVEL";
import type { HumanBowInstant } from "./HumanBowInstant";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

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
  const holder: ReturnType<typeof readHumanValidation<ReturnType<typeof AutoMovieMotionHumanEntry.held>>> = readHumanValidation(context, (): ReturnType<typeof AutoMovieMotionHumanEntry.held> => AutoMovieMotionHumanEntry.held(context, {
    prop: bow,
    side: "right",
    axis: "bow",
  }));
  if (!holder.success) return holder;
  const one: ReturnType<typeof readHumanValidation<number>> = readHumanValidation(context, (): number => HumanMotionBound.within(
    "bow holders",
    AutoMovieMotionHumanEntry.holding(context, bow).length,
    1,
    1,
    "hands",
  ));
  if (!one.success) return one;
  const requested: ReturnType<typeof readHumanValidation<number>> = readHumanValidation(context, (): number => HumanMotionBound.above(
    "duration",
    context.params.duration ?? 1,
    0,
    "s",
  ));
  if (!requested.success) return requested;
  const stroke: number = requested.value;
  const fixture: ReturnType<typeof readHumanValidation<ReturnType<typeof requireHumanObjectCheck>>> = readHumanValidation(context, (): ReturnType<typeof requireHumanObjectCheck> => requireHumanObjectCheck(
    AutoMovieMotionHumanObject.check(context, {
      prop: violin,
      kind: "fixture",
    }),
    "violin",
  ));
  if (!fixture.success) return fixture;
  const frame: IAutoMovieMotionFrameTargetSite & { entity: string } = {
    type: "site",
    entity: violin,
    site: string,
  };
  const course: ReturnType<typeof readHumanValidation<ReturnType<typeof AutoMovieMotionHumanInstrumentStroke.bowHair>>> = readHumanValidation(context, (): ReturnType<typeof AutoMovieMotionHumanInstrumentStroke.bowHair> =>
    AutoMovieMotionHumanInstrumentStroke.bowHair(context, {
      bow,
      string: frame,
      tilt: HUMAN_BOW_TILT[string],
      sounding: -0.4,
      travel: HUMAN_BOW_TRAVEL[direction ?? "down"],
      clearance: 0.035,
    }),
  );
  if (!course.success) return course;
  const { ready, contact, approach: travel, path }: AutoMovieMotionHumanInstrumentStroke.IBowHairPlan =
    course.value;
  const phases: IAutoMovieMotionHumanPhases<HumanBowInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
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
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: bow,
    site: "hairFrog",
  };
  const elbow: IAutoMovieMotionHumanReach.IElbow = { type: "forearmLevel" };
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(
    context,
    { phases },
  );
  const held: ReturnType<typeof AutoMovieMotionHumanCustody.prepareCarry> = AutoMovieMotionHumanCustody.prepareCarry(context, {
    phases,
    prop: bow,
    sides: ["right"],
    start: "start",
    end: "end",
  });
  if (!held.success)
    return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts: [held],
    });
  const approaching: ReturnType<typeof AutoMovieMotionHumanReach.prepareArm> = AutoMovieMotionHumanReach.prepareArm(
    context,
    {
      phases,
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
  );
  if (!approaching.success)
    return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts: [held, approaching],
    });
  const approach: IAutoMovieMotionHumanPreparedPart =
    joinHumanParts([...approaching.value.base, approaching.value.part]);
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    parts: [
      held,
      { ...approaching, value: approach },
      AutoMovieMotionHumanTrace.along(
        AutoMovieMotionHumanAuthoring.over(context, [base, approach]),
        {
          phases,
          start: "contact",
          end: "end",
          effector,
          frame,
          path,
          ratios: [0, phases.linear("contact", "end")(phases.time("lift")), 1],
          elbow,
        },
      ),
    ],
    family: "bowViolin",
    decisive: "contact",
    overlay: true,
  });
}
