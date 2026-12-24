import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { frameParts } from "./frameParts";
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
  const group: Set<number> = new Set(bodies);
  const relations = relationsAt(motion, second, side).map(({ a, b, lead }) => {
    const owners = (frame: typeof a): readonly number[] =>
      frameParts(frame).flatMap((part) => (part.type === "derived" ? [] : [part.body])).filter(
        (body) => body >= 0,
      );
    return { a: owners(a), b: owners(b), lead };
  });
  for (let size: number = -1; size !== group.size; ) {
    size = group.size;
    for (const { a, b, lead } of relations) {
      if (lead > 0 && a.some((body) => group.has(body)))
        for (const body of b)
        if (
        !isFixed(body)
      )
        group.add(body);
      if (lead < 1 && b.some((body) => group.has(body)))
        for (const body of a)
        if (
        !isFixed(body)
      )
        group.add(body);
    }
  }
  return group;
}
