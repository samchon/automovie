import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { humanArmMoveMove } from "./AutoMovieMotionHumanArmMove";
import { extendHumanArmPhrase } from "./extendHumanArmPhrase";
import { humanArmPhraseBearing } from "./humanArmPhraseBearing";
import { prepareHumanArmPhrasedStroke } from "./prepareHumanArmPhrasedStroke";

/*
 * Keep one hand transport and clock for both native and general paths.
 */
export function humanArmPhraseStrokePrimitive(
  props: IAutoMovieMotionHumanArmPhrase.IStrokeProps,
  validateOnset: Parameters<typeof prepareHumanArmPhrasedStroke>[1],
  prepared: boolean,
): IAutoMovieMotionHumanPrimitive {
  function target(
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
    resolution?: Parameters<IAutoMovieMotionHumanArmTarget.Frame>[2],
    projection?: Parameters<IAutoMovieMotionHumanArmTarget.Frame>[3],
  ): IAutoMovieMotionHumanArmTarget.ITarget {
    const progress: number = props.clock.progress(
      "strokeStart",
      "strokeEnd",
      seconds,
    );
    const at: IAutoMovieMotionHumanArmTarget.ITarget = props.path(
      posture,
      seconds,
      progress,
      resolution,
      projection,
    );
    if (progress <= 0) return at;
    if (prepared) {
      validateOnset?.(posture, seconds);
      return at;
    }
    return extendHumanArmPhrase(
      props,
      props.path(posture, seconds, 0, resolution, projection).point,
      at,
    );
  }
  const move: IAutoMovieMotionHumanPrimitive =
    humanArmMoveMove({
      body: props.body,
      side: props.side,
      from: 0,
      to: props.clock.duration,
      origin: props.origin,
      target,
      weight: (seconds: number): number =>
        props.clock.envelope(["start", "ready"], ["relax", "end"], seconds),
      curvature: props.manner?.curvature ?? 0,
    });
  return {
    ...move,
    contacts: humanArmPhraseBearing(props, "strokeStart", "relax"),
  };
}
