import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareBaseHangingSwingPlan as prepareSwing } from "../suspension-exercise/prepareBaseHangingSwingPlan";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";

/** Sample the exact elliptic pendulum on the authored window. */
export function prepareBaseHangingSwing<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISwing<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases } = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  if (!(0 <= start && start < end && end === phases.end && end < Infinity))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "end", value: end,
      reason: "the pendulum's crossings need a finite action ending at the swing boundary",
      fix: "end the action at the last swing second",
    });
  if ((props.keys?.length ?? 0) !== 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance", axis: "keys", value: props.keys,
      reason: "the elliptic clock uses the displayed shape's constant inertia",
      fix: "keep the displayed shape throughout this swing",
    });
  const { profile, pivot, axis, opening, supports } = prepareSwing(
    context,
    props,
    end,
  );
  const amplitude: number = profile.at(0).value;
  if (Math.abs(Math.abs(opening) - amplitude) > AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "amplitude", value: props.amplitude,
      reason: "the displayed body must begin at the requested turning angle",
      fix: "enter hanging at that turning point",
    });
  const pose: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(0);
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const sign: number = Math.sign(opening);
  const terminal: IAutoMovieMotionHumanPosture = turned(end);
  const events: IAutoMovieMotionEvent[] = [];
  for (let i: number = 0; ; i++) {
    const time: number = start + (i / 2 + 0.25) * profile.period;
    if (time > end) break;
    events.push({ name: `bottom${i + 1}`, time });
  }
  if (props.release === true) events.push({ name: "release", time: end });
  return prepareHumanPlan({
    end,
    events,
    contacts: supports.map((support) => ({ ...support, start: 0, end: 1 })),
    hands: ["left", "right"],
    base: { kind: props.release === true ? "airborne" : "hanging" },
    posture: (t): IAutoMovieMotionHumanPosture =>
      t <= start ? pose : t >= end ? terminal : turned(t),
  });

  function turned(t: number): IAutoMovieMotionHumanPosture {
    return {
      ...pose,
      rotation: {
        about: pivot,
        turn: rotation(sign * (profile.at(t - start).value - amplitude)),
      },
    };
  }
}
