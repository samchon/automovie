import type { IAutoMovieAffordanceDrive } from "@automovie/interface";

import { length, normalize } from "../vectors/vector3";
import type { IJointTraits } from "./IJointTraits";

/** Tell how a joint moves in its own frame. A turn or slide about no direction is refused. */
export function jointTraits({ kind, axis }: Pick<IAutoMovieAffordanceDrive, "kind" | "axis">): IJointTraits {
  const turns: boolean = kind === "hinge";
  if (!axis) return { turns, way: turns ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 } };
  if (!length(axis)) throw new RangeError("The axis of a joint needs a length above 0");
  return { turns, way: normalize(axis) };
}
