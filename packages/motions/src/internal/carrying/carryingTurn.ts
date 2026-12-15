import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
  AutoMovieMotionHumanTrunk,
} from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanCarrying } from "../../templates/interaction/carrying/AutoMovieMotionHumanCarrying";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { prepareReadHumanStanceObservation } from "../foot-support/prepareReadHumanStanceObservation";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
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
  const support: ReturnType<typeof AutoMovieMotionHumanStep.locomote<Instant>> = AutoMovieMotionHumanStep.locomote<Instant>(
    context,
    {
      phases,
      start: "travel",
      end: "arrive",
      mode: "walk",
      facing,
      turn: "step",
    },
  );
  return prepareHumanSupportedAction(context, phases, withContactWarnings(support, pose, clock), (
    base: IAutoMovieMotionHumanPreparedPart,
  ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> => {
    // The turn's stepping base supplies a neutral trunk. Restore the forward
    // bend supporting the load at entry, or the shoulders pull away from the
    // grips as soon as the turn starts.
    const overBase: ReturnType<typeof AutoMovieMotionHumanAuthoring.over> =
      AutoMovieMotionHumanAuthoring.over(context, [base]);
    const opening: ReturnType<ReturnType<typeof prepareReadHumanStanceObservation>> =
      prepareReadHumanStanceObservation(overBase)(0);
    if (!opening.success) return opening;
    const angle: number = flexion(context.entry.posture) - flexion(opening.value);
    const lean: ReturnType<typeof AutoMovieMotionHumanTrunk.lean<Instant>> | undefined =
      angle > 0
        ? AutoMovieMotionHumanTrunk.lean(overBase, {
            phases,
            start: "start",
            end: "end",
            rise: 0,
            fall: 0,
            toward: { type: "heading", azimuth: 0 },
            angle,
            share: "spine",
          })
        : undefined;
    if (lean !== undefined && !lean.success)
      return withContactWarnings({ ...lean, value: null }, opening);
    const carried: ReturnType<typeof AutoMovieMotionHumanCustody.share<Instant>> =
      AutoMovieMotionHumanCustody.share<Instant>(
        lean === undefined
          ? overBase
          : AutoMovieMotionHumanAuthoring.over(context, [base, lean.value]),
        {
          phases,
          prop,
          frame: { type: "root" },
          holders: [
            { side: "left", site: leftSite },
            { side: "right", site: rightSite },
          ],
          path: [
            {
              time: "start",
              pose: pose.value,
            },
          ],
          recourse: [],
        },
      );
    return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts: lean === undefined ? [carried] : [lean, carried],
      interrupts: INTERRUPTS,
    }), opening);
  });
}

/** Forward bend of the two spinal joints, in degrees. */
function flexion(posture: IAutoMovieMotionHumanPosture): number {
  return (posture.joints.spine?.[0] ?? 0) + (posture.joints.chest?.[0] ?? 0);
}
