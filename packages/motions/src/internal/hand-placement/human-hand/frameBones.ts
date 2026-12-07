import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import { humanHandFrameBones } from "../../hand-frame/humanHandFrameBones";
import { digital as humanHandDigital } from "./digital";

/**
 * Canonical hand and digit-region bones that the world frame requires.
 */
export function frameBones(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
): readonly AutoMovieHumanoidBone[] {
  return humanHandFrameBones(body, side, surface, humanHandDigital(surface));
}
