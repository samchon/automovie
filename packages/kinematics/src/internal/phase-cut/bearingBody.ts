import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { frameNeeds } from "./frameNeeds";

/**
 * The body whose load a relation bears, or -1 when both frames are fixed.
 *
 * The first frame bears and gives the normal, so it is the body of the second one. A
 * fixed body has no load of its own. When the second one is fixed it is the other one.
 */
export function bearingBody(
  { frames }: IAutoMovieResolvedStatement,
  bodies: readonly IAutoMovieResolvedBody[],
): number {
  const free = (side: number): number =>
    frameNeeds(frames[side]).map(([body]: readonly [number, number]): number => body).find((
      body: number,
    ): boolean => !bodies[body].fixed) ??
      -1;
  const second: number = free(1);
  return second < 0 ? free(0) : second;
}
