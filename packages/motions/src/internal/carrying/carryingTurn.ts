import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanCarrying } from "../../templates/interaction/carrying/AutoMovieMotionHumanCarrying";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { prepareHumanOperand } from "../motion-compiler/composition/prepareHumanOperand";
import { prepareTurningCarry } from "../motion-compiler/composition/prepareTurningCarry";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { INTERRUPTS } from "./INTERRUPTS";
import type { Instant } from "./Instant";

/**
 * Turn in place with a rigid prop held in both hands: the stepping turn of
 * `AutoMovieMotionHumanLocomotion.turnInPlace` over the authored seconds, the
 * prop kept where it rode on the body at entry, in the performer's root frame.
 */
export function carryingTurn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.ITurn>,
): ReturnType<typeof prepareHumanSupportedAction> {
  const { prop, leftSite, rightSite, facing, seconds, hold }: AutoMovieMotionHumanCarrying.ITurn =
    context.params;
  const entered: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!entered.success) return entered;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  const travel: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "seconds",
    seconds,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      open: "minimum",
      unit: "s",
    },
  );
  if (!travel.success) return travel;
  const resting: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "hold",
    hold ?? 0,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
    },
  );
  if (!resting.success) return resting;
  const pose: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareRelative>> =
    AutoMovieMotionHumanFrame.prepareRelative(context, {
      target: { type: "root", entity: prop }, in: { type: "root" },
    })(0);
  if (!pose.success) return pose;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<Instant>> = AutoMovieMotionHumanPhases.sequenceResult<Instant>(
    context,
    {
      phases: [
        { name: "travel", length: travel.value, fixed: true, event: false },
        {
          name: "arrive",
          length: resting.value,
          fixed: true,
        },
      ],
    },
  );
  if (!clock.success) return withContactWarnings(clock, pose);
  const phases: IAutoMovieMotionHumanPhases<Instant> = clock.value;
  const stepped: IAutoMovieMotionHumanAuthoring.IPartOutcome = prepareHumanOperand(
    context,
    phases,
    "stepLocomote",
    {
      type: "stepLocomote",
      props: {
        start: "travel",
        end: "arrive",
        mode: "walk",
        facing,
        turn: "step",
      },
    },
    0,
  );
  const support: Exclude<IAutoMovieMotionHumanAuthoring.IPartOutcome, IAutoMovieMotionHumanPreparedPart> =
    "success" in stepped ? stepped : { success: true, value: stepped };
  return prepareHumanSupportedAction(context, phases, withContactWarnings(support, pose, clock), (
    base: IAutoMovieMotionHumanPreparedPart,
  ): ReturnType<typeof prepareTurningCarry> =>
    prepareTurningCarry(context, phases, base, { prop, leftSite, rightSite, pose: pose.value }, INTERRUPTS),
  );
}
