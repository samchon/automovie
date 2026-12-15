import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import type { IHumanBendCarried as ICarried } from "../bend-search/IHumanBendCarried";

/**
 * The hint of an unloaded arm: `arm` with the `hang` preset, widened by a
 * share.
 */
export function bendPrepareHang(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  out: number,
): (posture: ICarried) => IAutoMovieVector3 {
  return AutoMovieMotionHumanBend.prepareArm(body, side, "hang", out);
}
