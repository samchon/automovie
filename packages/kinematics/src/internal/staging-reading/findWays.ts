import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IBodyHolder } from "./IBodyHolder";
import type { ILinkWalk } from "./ILinkWalk";
import type { IReadSource } from "./IReadSource";
import type { IReadWays } from "./IReadWays";
import type { IStatementSources } from "./IStatementSources";
import { walkUp } from "./walkUp";

/**
 * Find the unknowns that change what a statement compares, and those that it lets move.
 *
 * What lies above two links moves them together and changes nothing between them. So an
 * unknown on both ways to the world is left out: two walks switch it in and out again.
 *
 * What goes to a target moves without it. Where both ways lead through one body, neither
 * side can be told from the other, and everything on the way may move. Each comparison is judged
 * by itself, and one in which nothing goes anywhere lets nothing move.
 *
 * @param roots The numbering, by `numberUnknowns`.
 * @param holders What each body is fixed to, or `null`.
 * @reference [hpp-constraints](https://github.com/humanoid-path-planner/hpp-constraints): relative-pose configuration variable grouping.
 */
export function findWays(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  holders: readonly (IBodyHolder | null)[],
  { compared, moved, lets }: Pick<IStatementSources, "compared" | "moved" | "lets">,
): IReadWays {
  const reads: Set<number> = new Set<number>();
  const walked: Map<string, ILinkWalk> = new Map();
  for (const source of compared)
    for (const unknown of between(source)) reads.add(unknown);
  if (lets !== "moved" || moved === null)
    return { reads, may: lets === "none" ? new Set<number>() : reads };
  const goes = ({ body, link }: IReadSource["ends"][number]): boolean => moved.ends.some(
    (end): boolean => end.body === body && end.link === link,
  );
  const may: Set<number> = new Set<number>();
  for (const source of compared) {
    const own: readonly ILinkWalk[] = source.ends.filter(goes).map(walk);
    if (own.length === 0) continue;
    const others: readonly ILinkWalk[] = source.ends.filter((end): boolean => goes(end) === false).map(
      walk,
    );
    const joined: boolean = own.some(({ bodies }): boolean =>
      others.some((other): boolean =>
        Array.from(bodies).some((body: number): boolean =>
          other.bodies.has(body),
        ),
      ),
    );
    const read: ReadonlySet<number> = new Set<number>(between(source));
    for (const unknown of read)
      if (
      joined ||
      own.some((
      { unknowns },
    ): boolean => unknowns.has(unknown))
    )
      may.add(unknown);
  }
  return { reads, may };

  function between(source: IReadSource): Iterable<number> {
    const read: Set<number> = new Set<number>(source.unknowns);
    const [first, ...rest] = walks(source);
    if (first === undefined) return read;
    if (source.world) for (const unknown of first.unknowns) read.add(unknown);
    for (const { unknowns } of rest) {
      for (const unknown of unknowns)
        if (
        source.world ||
        first.unknowns.has(unknown) === false
      )
        read.add(unknown);
      if (source.world === false)
        for (const unknown of first.unknowns)
        if (
        unknowns.has(unknown) ===
        false
      )
        read.add(unknown);
    }
    return read;
  }

  function walks({ ends }: IReadSource): readonly ILinkWalk[] {
    return ends.map(walk);
  }

  function walk(
    { body, link }: { readonly body: number; readonly link: number },
  ): ILinkWalk {
    const key: string = `${body}.${link}`;
    let found: ILinkWalk | undefined = walked.get(key);
    if (found === undefined) {
      found = walkUp(staging, roots, holders, { body, link });
      walked.set(key, found);
    }
    return found;
  }
}
