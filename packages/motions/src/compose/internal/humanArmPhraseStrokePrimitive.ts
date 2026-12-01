import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { prepareHumanArmMoveMove } from "./AutoMovieMotionHumanArmMove";
import { prepareExtendHumanArmPhrase } from "./extendHumanArmPhrase";
import type { IMotionIntervalPrepared } from "./IMotionIntervalPrepared";
import { prepareMotionClock } from "./prepareMotionClock";
import { humanArmPhraseBearing } from "./humanArmPhraseBearing";

/*
 * Keep one hand transport and clock for both native and general paths.
 */
export function humanArmPhraseStrokePrimitive(
  props: IAutoMovieMotionHumanArmPhrase.IStrokeProps,
  validateOnset:
    | ((posture: IAutoMovieMotionHumanPosture, t: number) => void)
    | undefined,
  prepared: boolean,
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
    if (prepared) {
      validateOnset?.(posture, t);
      return placed;
    }
    return extended(props.path(posture, t, 0, projection).point, placed);
  }
  const move: IAutoMovieMotionHumanPrimitive =
    prepareHumanArmMoveMove({
      body: props.body,
      side: props.side,
      from: 0,
      to: props.clock.duration,
      origin: props.origin,
      target,
      weight: (t: number): number =>
        props.clock.envelope(["start", "ready"], ["relax", "end"], t),
      curvature: props.manner?.curvature ?? 0,
    });
  return {
    ...move,
    contacts: humanArmPhraseBearing(props, "strokeStart", "relax"),
  };
}
