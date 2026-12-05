import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { humanArmPhraseBearing } from "./humanArmPhraseBearing";
import { prepareExtendHumanArmPhrase } from "./prepareExtendHumanArmPhrase";
import { prepareHumanArmMoveMove } from "./prepareHumanArmMoveMove";
import { prepareHumanArmTargetPoint } from "../arm-targeting/prepareHumanArmTargetPoint";

/**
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
  const extended: ReturnType<typeof prepareExtendHumanArmPhrase> =
    prepareExtendHumanArmPhrase(props);
  const about: ReturnType<typeof prepareHumanArmTargetPoint> =
    prepareHumanArmTargetPoint(props.origin);
  return {
    ...prepareHumanArmMoveMove({
      body: props.body,
      side: props.side,
      start: 0,
      end: props.clock.end,
      origin: props.origin,
      target: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
        evaluation?: IAutoMovieMotionHumanEvaluation,
      ): IAutoMovieMotionHumanArmTarget.ITarget =>
        extended(
          about(posture),
          props.target(posture, t, projection, evaluation),
        ),
      weight: props.clock.envelope(["start", "stroke"], ["relax", "end"]),
      curvature: props.manner?.curvature ?? 0,
    }),
    contacts: humanArmPhraseBearing(props, "stroke", "relax"),
  };
}
