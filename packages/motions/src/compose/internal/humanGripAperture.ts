import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanGripAperture } from "./prepareHumanGripAperture";

/*
 * The grip aperture of a hand shape: the distance between the thumb's and the
 * index finger's tips, Jeannerod's measure of hand opening.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter joints: The digit angles.
 * Returns: Metres.
 */
export function humanGripAperture(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  joints: IAutoMovieMotionHumanPosture["joints"],
): number {
  return prepareHumanGripAperture(body, side)(joints);
}
