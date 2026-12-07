import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { prepareFrozen as gymnasticsFlightPrepareFrozen } from "../airborne-motion/gymnastics-flight/prepareFrozen";
import { prepareFloorEntryBlend } from "./prepareFloorEntryBlend";

/**
 * A floor law's posture with its way down taken from the entry: the law's own
 * posture once its way down is done or when it was entered standing, and
 * before that the blend from the displayed entry to the law's posture at the
 * end of its way down, which is prepared here over the base the law is
 * written over.
 * Parameter body: The body.
 * Parameter entered: The displayed entry; null when the law was entered standing.
 * Parameter end: The end of the law's way down, seconds.
 * Parameter weight: How far down the body is at a time, in [0, 1].
 * Parameter posture: The law's posture at a time over a base posture.
 * Parameter base: The base posture the law is written over at `end`.
 * Returns: The posture at a time over a base posture.
 */
export function prepareFloorEntryDescent(
  body: IAutoMovieMotionHumanBody,
  entered: IAutoMovieMotionHumanPosture | null,
  end: number,
  weight: (t: number) => number,
  posture: IAutoMovieMotionHumanPrimitive["write"],
  base: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPrimitive["write"] {
  if (entered === null) return posture;
  const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
  const arrived: IAutoMovieMotionHumanPosture = gymnasticsFlightPrepareFrozen(
    body,
  )(posture(base, end, undefined, project));
  const transition: (weight: number) => IAutoMovieMotionHumanPosture =
    prepareFloorEntryBlend(body, entered, arrived);
  return (
    over: IAutoMovieMotionHumanPosture,
    t: number,
    before?: IAutoMovieMotionHumanPrimitive.Reader,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture => {
    const w: number = weight(t);
    return w >= 1 ? posture(over, t, before, projection) : transition(w);
  };
}
