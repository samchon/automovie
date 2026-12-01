import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { humanArmTargetPoint } from "./humanArmTargetPoint";
import { extendHumanArmPhrase } from "./extendHumanArmPhrase";
import { humanArmPhraseBearing } from "./humanArmPhraseBearing";

/*
 * A visit: the hand goes to a place, stays on it and comes back (a touch, an
 * offered hand, a hand laid on a table, a mimed grasp). It travels from
 * `start` to `stroke`, stays until `relax` and is back at `end`.
 * Parameter props: The phrase and the place's target.
 * Returns: The primitive, with a contact window from `stroke` to `relax` when
 * the phrase states a contact.
 */
export function humanArmPhraseVisit(
  props: IAutoMovieMotionHumanArmPhrase.IVisitProps,
): IAutoMovieMotionHumanPrimitive {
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
        projection?: IAutoMovieMotionHumanPosture.Projection,
        evaluation?: IAutoMovieMotionHumanEvaluation,
      ): IAutoMovieMotionHumanArmTarget.ITarget =>
        extendHumanArmPhrase(
          props,
          humanArmTargetPoint(posture, props.origin),
          props.target(posture, seconds, projection, evaluation),
        ),
      weight: (seconds: number): number =>
        props.clock.envelope(["start", "stroke"], ["relax", "end"], seconds),
      curvature: props.manner?.curvature ?? 0,
    }),
    contacts: humanArmPhraseBearing(props, "stroke", "relax"),
  };
}
