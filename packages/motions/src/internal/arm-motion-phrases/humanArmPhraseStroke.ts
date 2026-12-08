import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { prepareMotionClock } from "../floor-support/kneeling/prepareMotionClock";
import type { IMotionIntervalPrepared } from "../phase-clock/IMotionIntervalPrepared";
import { humanArmPhraseBearing } from "./humanArmPhraseBearing";
import { prepareExtendHumanArmPhrase } from "./prepareExtendHumanArmPhrase";
import { prepareHumanArmMoveMove } from "./prepareHumanArmMoveMove";

/**
 * A stroke: the hand is brought to a ready pose by `ready`, waits until
 * `strokeStart`, follows a path until `strokeEnd`, stays at the path's end
 * until `relax` and is back at `end` (a gesture, a guard, a drawn line).
 * Parameter props: The phrase and the path: current target at progress 0 through
 * 1, optionally borrowing same-body FK and genuine ROM metadata as its
 * fourth/fifth arguments only during that invocation.
 * Returns: The primitive, with a contact window from `strokeStart` to `relax`
 * when the phrase states a contact.
 */
export function humanArmPhraseStroke(
  props: IAutoMovieMotionHumanArmPhrase.IStrokeProps,
): IAutoMovieMotionHumanPrimitive {
  const interval: IMotionIntervalPrepared = prepareMotionClock(
    props.clock,
    "strokeStart",
    "strokeEnd",
  );
  const extended: ReturnType<typeof prepareExtendHumanArmPhrase> =
    prepareExtendHumanArmPhrase(props);
  function target(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanArmTarget.ITarget {
    const ratio: number = interval.progress(t);
    const placed: IAutoMovieMotionHumanArmTarget.ITarget = props.path(
      posture,
      t,
      ratio,
      projection,
    );
    if (ratio <= 0) return placed;
    return extended(props.path(posture, t, 0, projection).point, placed);
  }
  const move: IAutoMovieMotionHumanPrimitive = prepareHumanArmMoveMove({
    body: props.body,
    side: props.side,
    start: 0,
    end: props.clock.end,
    origin: props.origin,
    target,
    weight: props.clock.envelope(["start", "ready"], ["relax", "end"]),
    curvature: props.manner?.curvature ?? 0,
  });
  return {
    ...move,
    contacts: humanArmPhraseBearing(props, "strokeStart", "relax"),
  };
}
