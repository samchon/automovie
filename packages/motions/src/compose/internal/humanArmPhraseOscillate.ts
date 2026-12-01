import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { prepareMotionClockWave } from "./prepareMotionClockWave";
import { humanArmPhraseBearing } from "./humanArmPhraseBearing";

/*
 * An oscillation: the hand is brought to a pose by `ready`, moves back and
 * forth about it from `strokeStart` to `strokeEnd` and is back at `end` (a
 * wave, a pump, a rub).
 * Parameter props: The phrase, the cycle count and the pose: the target at a
 * swing in [-1, 1] about the pose.
 * Returns: The primitive, with a contact window from `strokeStart` to
 * `strokeEnd` when the phrase states a contact.
 */
export function humanArmPhraseOscillate(
  props: IAutoMovieMotionHumanArmPhrase.IOscillateProps,
): IAutoMovieMotionHumanPrimitive {
  const extent: number =
    props.contact === undefined ? (props.manner?.extent ?? 1) : 1;
  const wave: (seconds: number) => number = prepareMotionClockWave(
    props.clock,
    ["strokeStart", "strokeEnd"],
    props.cycles,
  );
  return {
    ...AutoMovieMotionHumanArmMove.move({
      body: props.body,
      side: props.side,
      from: 0,
      to: props.clock.duration,
      origin: props.origin,
      target: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanArmTarget.ITarget =>
        props.pose(posture, seconds, extent * wave(seconds)),
      weight: (seconds: number): number =>
        props.clock.envelope(["start", "ready"], ["relax", "end"], seconds),
      curvature: props.manner?.curvature ?? 0,
    }),
    contacts: humanArmPhraseBearing(props, "strokeStart", "strokeEnd"),
  };
}
