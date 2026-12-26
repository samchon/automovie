import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { carriedThrough } from "../frame-reading/carriedThrough";
import { relationsAt } from "./relationsAt";

/**
 * Numbers of some bodies and of everything that relations let them carry at a second.
 *
 * A relation gives the one side its place by the share of its `lead`, and the other side by
 * the rest. Whatever is given a part of its place by a body of the group belongs to it,
 * except what stands fixed.
 */
export function carriedBodies(
  motion: IAutoMovieStagedMotion,
  isFixed: (body: number) => boolean,
  bodies: Iterable<number>,
  second: number,
  side: AutoMovieCompilerSide,
): ReadonlySet<number> {
  return carriedThrough(relationsAt(motion, second, side), bodies, isFixed);
}
