import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import { carriedBodies } from "./carriedBodies";

/** Numbers of some bodies and of all that they carry at a second, rising. */
export function carriedGroup(
  { motion, staging }: IMeasureContext,
  bodies: Iterable<number>,
  second: number,
  side: AutoMovieCompilerSide,
): Int32Array {
  return Int32Array.from(
    carriedBodies(motion, (body) => staging.bodies[body]!.fixed, bodies, second, side),
  ).sort();
}
