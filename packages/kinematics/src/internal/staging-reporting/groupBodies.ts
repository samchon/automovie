import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedSet,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { carriedBodies } from "../motion-measuring/carriedBodies";

/** Numbers of the bodies of a group at a second, with what they carry where that belongs to it. */
export function groupBodies(
  { motion, staging }: IMeasureContext,
  { carried, parts }: IAutoMovieResolvedSet,
  second: number,
  side: AutoMovieCompilerSide,
): ReadonlySet<number> {
  const own: readonly number[] = parts.map(({ body }) => body);
  return carried
    ? carriedBodies(
        motion,
        (body) => staging.bodies[body]!.fixed,
        own,
        second,
        side,
      )
    : new Set(own);
}
