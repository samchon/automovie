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
  /** Index only bodies asked for a walk, with the root at link -1. */
  const walked: (Map<number, ILinkWalk> | undefined)[] = new Array(staging.bodies.length);

  return ({ compared, moved, lets }) => {
    const between: readonly ReadonlySet<number>[] = compared.map(readBetween);
    const reads: ReadonlySet<number> = between.length === 1
      ? between[0]!
      : new Set(between.flatMap((one) => [...one]));
    if (lets !== "moved" || moved === null)
      return { reads, may: lets === "none" ? new Set<number>() : reads };
    const goes: (end: IReadSource["ends"][number]) => boolean = indexMovedEnds(moved.ends);
    const named: ReadonlySet<number> = new Set(moved.unknowns);
    const may: Set<number> = new Set();
    for (let index: number = 0; index < compared.length; ++index) {
      const { ends, unknowns } = compared[index]!;
      for (let i: number = 0; i < unknowns.length; ++i) {
        const unknown: number = unknowns[i]!;
        if (named.has(unknown)) may.add(unknown);
      }
      const own: ILinkWalk[] = [];
      const others: ILinkWalk[] = [];
      for (let i: number = 0; i < ends.length; ++i) {
        const end = ends[i]!;
        if (goes(end)) own.push(walk(end));
        else others.push(walk(end));
      }
      if (own.length === 0) continue;
      let joined: boolean = false;
      outer: for (let i: number = 0; i < own.length; ++i) {
        const bodies = own[i]!.bodies;
        for (let j: number = 0; j < others.length; ++j) {
          const otherBodies = others[j]!.bodies;
          for (const body of bodies) {
            if (otherBodies.has(body)) {
              joined = true;
              break outer;
            }
          }
        }
      }
      const span: ReadonlySet<number> = between[index]!;
      if (joined) {
        for (const unknown of span) may.add(unknown);
      } else if (own.length === 1) {
        const ownUnknowns = own[0]!.unknowns;
        for (const unknown of span)
          if (ownUnknowns.has(unknown)) may.add(unknown);
      } else {
        for (let i: number = 0; i < own.length; ++i)
          for (const unknown of own[i]!.unknowns)
            if (span.has(unknown)) may.add(unknown);
      }
    }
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
    let links: Map<number, ILinkWalk> | undefined = walked[body];
    if (links === undefined || links === null) {
      links = new Map<number, ILinkWalk>();
      walked[body] = links;
    }
    let found: ILinkWalk | undefined = links.get(link);
    if (found === undefined)
      links.set(link, found = walkUp(staging, roots, holders, { body, link }));
    return found;
  }
}

function indexMovedEnds(
  ends: readonly IReadSource["ends"][number][],
): (end: IReadSource["ends"][number]) => boolean {
  if (ends.length === 0) return (): boolean => false;
  if (ends.length === 1) {
    const only = ends[0]!;
    const body: number = only.body;
    const link: number = only.link;
    return (end): boolean => end.body === body && end.link === link;
  }
  const byBody: Map<number, Set<number>> = new Map<number, Set<number>>();
  for (let i: number = 0; i < ends.length; ++i) {
    const end = ends[i]!;
    const body: number = end.body;
    const link: number = end.link;
    let links: Set<number> | undefined = byBody.get(body);
    if (links === undefined) {
      links = new Set<number>();
      byBody.set(body, links);
    }
    links.add(link);
  }
  return ({ body, link }): boolean => byBody.get(body)?.has(link) === true;
}
