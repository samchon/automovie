import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  AutoMovieCoreXpbdBody,
} from "../../physics/solver/AutoMovieCoreXpbdBody";
import { scale } from "../vectors/vector3";

/*
 * The impulse a body receives, the combined impulse times its signed gain; null
 * for a kinematic body.
 */
export function transfer(
  body: AutoMovieCoreXpbdBody,
  combined: IAutoMovieVector3,
  gain: number,
): IAutoMovieVector3 | null {
  if (!body.isDynamic()) return null;
  return scale(combined, gain);
}
