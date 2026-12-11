import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { DOWN } from "../reference-frames/DOWN";
import { FORWARD } from "../reference-frames/FORWARD";
import { UP } from "../reference-frames/UP";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IBaseHangingSwingPlan } from "../suspension-exercise/IBaseHangingSwingPlan";
import { prepareBaseHangingSwingPlan as prepareSwing } from "../suspension-exercise/prepareBaseHangingSwingPlan";
import { prepareHumanPlan } from "./prepareHumanPlan";

/** Sample the exact elliptic pendulum on the authored window. */
export function prepareBaseHangingSwing<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISwing<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  return placeBaseHangingSwing(context, props, (end) =>
    prepareSwing(context, props, end),
  );
}

/** Place a bound pendulum on terms of the author's clock. */
export function placeBaseHangingSwing<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISwingWindow<Instant>,
  read: (end: number) => IBaseHangingSwingPlan,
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
  if (props.draw !== undefined && start === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "start", value: start,
      reason: "the controlled draw needs time before the swing starts",
      fix: "place the passive swing after a positive draw interval",
    });
  const { profile, pivot, axis, opening, supports, admitEnd } = read(end);
  admitEnd(end);
  const amplitude: number = profile.at(0).value;
  if (props.draw === undefined && Math.abs(Math.abs(opening) - amplitude) > AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "amplitude", value: amplitude,
      reason: "the displayed body must begin at the requested turning angle",
      fix: "enter hanging at that turning point",
    });
  const pose: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(0);
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const sign: number = props.draw === undefined
    ? Math.sign(opening)
    : drawSign(axis, pose.yaw, props.draw);
  const baseline: number = props.draw === undefined ? sign * amplitude : opening;
  const draw = props.draw === undefined ? undefined : AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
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
      t <= 0 ? pose : t >= end ? terminal : turned(t),
  });

  function turned(t: number): IAutoMovieMotionHumanPosture {
    const angle: number = t >= start
      ? sign * profile.at(t - start).value - baseline
      : draw === undefined ? 0 : (sign * amplitude - opening) * draw(t / start);
    return {
      ...pose,
      rotation: {
        about: pivot,
        turn: rotation(angle),
      },
    };
  }
}

/** Choose the hinge direction that carries the body toward its heading. */
function drawSign(axis: IAutoMovieVector3, yaw: number, draw: "forward" | "backward"): number {
  const heading: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle(UP)(yaw),
    FORWARD,
  );
  const forward: number = AutoMovieEngineVector3.dot(
    heading,
    AutoMovieEngineVector3.cross(axis, DOWN),
  );
  if (Math.abs(forward) <= Math.sin(
    AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * AutoMovieEngineQuaternion.DEG2RAD,
  ))
    throw new AutoMovieMotionHumanRefusal({
      kind: "base", axis: "draw", value: draw,
      reason: "the athlete's heading is along the hinge and has no draw side",
      fix: "face across the bar before beginning the draw",
    });
  return Math.sign(forward) * (draw === "forward" ? 1 : -1);
}
