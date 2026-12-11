import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBowViolinParams,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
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
import { AutoMovieMotionHumanRefusal } from "../../law";
import { requireHumanObjectCheck } from "../object-affordances/requireHumanObjectCheck";
import { AutoMovieMotionHumanObject } from "../../perform";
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
): IAutoMovieMotionHumanPrepared {
  const {
    bow,
    violin,
    string,
    direction,
  }: IAutoMovieMotionHumanBowViolinParams = context.params;
  AutoMovieMotionHumanEntry.held(context, {
    prop: bow,
    side: "right",
    axis: "bow",
  });
  AutoMovieMotionHumanRefusal.Bound.within(
    "bow holders",
    AutoMovieMotionHumanEntry.holding(context, bow).length,
    1,
    1,
    "hands",
  );
  const stroke: number = AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    context.params.duration ?? 1,
    0,
    "s",
  );
  requireHumanObjectCheck(
    AutoMovieMotionHumanObject.check(context, {
      prop: violin,
      kind: "fixture",
    }),
    "violin",
  );
  const frame: IAutoMovieMotionFrameTargetSite & { entity: string } = {
    type: "site",
    entity: violin,
    site: string,
  };
  const { ready, contact, approach: travel, path }: AutoMovieMotionHumanInstrumentStroke.IBowHairPlan =
    AutoMovieMotionHumanInstrumentStroke.bowHair(context, {
      bow,
      string: frame,
      tilt: HUMAN_BOW_TILT[string],
      sounding: -0.4,
      travel: HUMAN_BOW_TRAVEL[direction ?? "down"],
      clearance: 0.035,
    });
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
  const approach: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.arm(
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
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      approach,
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
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: bow,
        sides: ["right"],
        start: "start",
        end: "end",
      }),
    ],
    family: "bowViolin",
    decisive: "contact",
    overlay: true,
  });
}
