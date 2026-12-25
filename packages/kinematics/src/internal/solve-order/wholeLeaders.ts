import { AutoMovieGeometryDependency as Dependency } from "@automovie/geometry";
import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IRelationShareRow } from "./IRelationShareRow";
import { frameBodies } from "./frameBodies";
import { holdOf } from "./holdOf";
import { nameLeadingLink } from "./nameLeadingLink";

/**
 * Find for each body the relation that gives it its whole place, or -1.
 *
 * Several relations count as one leader when their leading frames lie on one link or all
 * in the world, and the one with the smallest number speaks for them. Unlike ones leave
 * the body without a single leader. A surface contact never cancels a frames relation that
 * fixes the root link in all six directions. In each ring of bodies that lead each other the
 * one with the greatest number has none, so following the answers always ends.
 *
 * Whether the leading frame is rigid in a link is left to the caller.
 */
export function wholeLeaders(
  staging: IAutoMovieResolvedStaging,
  rows: readonly IRelationShareRow[],
): Int32Array {
  const leaders: Int32Array = new Int32Array(staging.bodies.length).fill(-1);
  const holders: (readonly number[])[] = staging.bodies.map(
    (): readonly number[] => [],
  );
  const sorted: readonly IRelationShareRow[] = [...rows].sort(
    (a, b): number => a.relation - b.relation,
  );
  const hasWholeFrame: Set<number> = new Set();
  for (const { relation, share } of sorted) {
    if (share !== 0 && share !== 1) continue;
    const resolved = staging.statements[relation]!;
    const followers: readonly number[] = frameBodies(resolved.frames[share]!);
    if (followers.length !== 1) continue;
    const body: number = followers[0]!;
    const held = holdOf(resolved, body);
    if (held !== null && isRigidToRoot(staging, body, held.link))
      hasWholeFrame.add(body);
  }
  const names: Map<number, string | null> = new Map<number, string | null>();
  for (const { relation, share } of sorted) {
    if (share !== 0 && share !== 1) continue;
    const { statement, frames } = staging.statements[relation]!;
    const followers: readonly number[] = frameBodies(frames[share]!);
    if (followers.length !== 1) continue;
    const body: number = followers[0]!;
    if (staging.bodies[body]!.fixed) continue;
    if (
      hasWholeFrame.has(body) &&
      statement.type === "relation" &&
      statement.meet === "surfaces"
    )
      continue;
    const name: string | null = nameLeadingLink(frames[1 - share]!);
    if (names.has(body) === false) {
      names.set(body, name);
      leaders[body] = relation;
      holders[body] = frameBodies(frames[1 - share]!);
    } else if (name === null || names.get(body) !== name) {
      names.set(body, null);
      leaders[body] = -1;
      holders[body] = [];
    }
  }
  for (;;) {
    const rings: readonly number[] = Dependency.couple(holders);
    const greatest: Map<number, number> = new Map<number, number>();
    rings.forEach((ring: number, body: number): void => {
      if (ring !== body || holders[body]!.includes(body))
        greatest.set(ring, body);
    });
    if (greatest.size === 0) return leaders;
    for (const body of greatest.values()) {
      leaders[body] = -1;
      holders[body] = [];
    }
  }
}

function isRigidToRoot(
  staging: IAutoMovieResolvedStaging,
  body: number,
  link: number,
): boolean {
  const { links } = staging.bodies[body]!.rig;
  for (let at: number = link; at > 0; at = links[at]!.parent)
    if (links[at]!.count > 0) return false;
  return true;
}
