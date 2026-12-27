import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IBodyHolder } from "./IBodyHolder";
import type { ILinkWalk } from "./ILinkWalk";
import type { IReadSource } from "./IReadSource";
import type { IReadWays } from "./IReadWays";
import type { IStatementSources } from "./IStatementSources";
import { walkUp } from "./walkUp";

/**
 * Prepare to find the unknowns that change what a statement compares, and those that it lets move.
 *
 * What lies above two links moves them together and changes nothing between them. So an
 * unknown on both ways to the world is left out: two walks switch it in and out again. The way of a
 * link hangs on the rigs and the holders alone, so every link is walked once for all statements.
 *
 * What goes to a target moves without it. Where both ways lead through one body, neither
 * side can be told from the other, and everything on the way may move. Each comparison is judged
 * by itself, and one in which nothing goes anywhere lets nothing move.
 *
 * @param roots The numbering, by `numberUnknowns`.
 * @param holders What each body is fixed to, or `null`.
 * @reference [hpp-constraints](https://github.com/humanoid-path-planner/hpp-constraints): relative-pose configuration variable grouping.
 */
export function prepareWays(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  holders: readonly (IBodyHolder | null)[],
): (
  sources: Pick<IStatementSources, "compared" | "moved" | "lets">,
) => IReadWays {
  /** The walks of each body by its link, the root by -1. */
  const walked: Map<number, ILinkWalk>[] = staging.bodies.map(() => new Map());

  return ({ compared, moved, lets }) => {
    const between: readonly ReadonlySet<number>[] = compared.map(readBetween);
    const reads: ReadonlySet<number> = between.length === 1
      ? between[0]!
      : new Set(between.flatMap((one) => [...one]));
    if (lets !== "moved" || moved === null)
      return { reads, may: lets === "none" ? new Set<number>() : reads };
    const goes = ({ body, link }: IReadSource["ends"][number]): boolean => moved.ends.some(
      (end) => end.body === body && end.link === link,
    );
    const named: ReadonlySet<number> = new Set(moved.unknowns);
    const may: Set<number> = new Set();
    compared.forEach(({ ends, unknowns }, index) => {
      for (const unknown of unknowns) if (named.has(unknown)) may.add(unknown);
      const own: readonly ILinkWalk[] = ends.filter(goes).map(walk);
      if (own.length === 0) return;
      const others: readonly ILinkWalk[] = ends.filter((end) => !goes(end)).map(walk);
      const joined: boolean = own.some(({ bodies }) =>
        others.some((other) => [...bodies].some((body) => other.bodies.has(body))),
      );
      for (const unknown of between[index]!)
        if (joined || own.some(({ unknowns }) => unknowns.has(unknown)))
          may.add(unknown);
    });
    return { reads, may };
  };

  function readBetween(
    { ends, unknowns: named, world }: IReadSource,
  ): ReadonlySet<number> {
    const read: Set<number> = new Set(named);
    const [first, ...rest] = ends.map(walk);
    if (first === undefined) return read;
    if (world) for (const unknown of first.unknowns) read.add(unknown);
    for (const { unknowns } of rest) {
      for (const unknown of unknowns)
        if (world || !first.unknowns.has(unknown)) read.add(unknown);
      if (!world)
        for (const unknown of first.unknowns)
          if (!unknowns.has(unknown)) read.add(unknown);
    }
    return read;
  }

  function walk(
    { body, link }: Pick<IReadSource["ends"][number], "body" | "link">,
  ): ILinkWalk {
    let found: ILinkWalk | undefined = walked[body]!.get(link);
    if (found === undefined)
      walked[body]!.set(link, found = walkUp(staging, roots, holders, { body, link }));
    return found;
  }
}
