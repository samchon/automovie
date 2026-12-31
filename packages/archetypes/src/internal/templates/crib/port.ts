import type { IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";

import type { Point } from "./Point";
import type { Turn } from "./Turn";
import { frameAt } from "./frameAt";

/** A leaf or frame mounting port at one place. */
export function port(
  at: Point = [0, 0, 0],
  turn?: Turn,
  accepts: IAutoMoviePartPort["accepts"] = "support",
  fit?: IAutoMoviePartPort["fit"],
): IAutoMoviePartPort {
  return AutoMovieArchetypeLocalFrame.port(frameAt(at, turn), accepts, fit);
}
