import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { relationEnds } from "./relationEnds";

/**
 * Tell which bodies hang together with each body through relations, at whatever second they hold.
 *
 * What strikes one of them can reach every other one. Through what stands fixed nothing goes on.
 *
 * @returns One list for each body, with the body itself in it. Bodies that hang together share it.
 */
export function joinBodies(
  { bodies, statements }: Pick<IAutoMovieResolvedStaging, "bodies" | "statements">,
): readonly (readonly number[])[] {
  const groups: number[][] = bodies.map((_, body) => [body]);
  for (const one of statements) {
    if (one.statement.type !== "relation") continue;
    const [first, ...others]: readonly number[] = relationEnds(one).filter(
      (body) => !bodies[body].fixed,
    );
    for (const other of others) {
      const [into, from]: readonly [number[], number[]] = [
        groups[first],
        groups[other],
      ];
      if (into === from) continue;
      into.push(...from);
      for (const body of from) groups[body] = into;
    }
  }
  return groups;
}
