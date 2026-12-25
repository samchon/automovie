import type {
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IRelationShareRow } from "./IRelationShareRow";
import { frameBodies } from "./frameBodies";

/** List the bodies without an open joint that several relations place together, each with a part. */
export function findShared(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  shares: readonly IRelationShareRow[],
  open: ReadonlySet<number>,
): readonly IAutoMovieResolvedOrder.IShared[] {
  const relations: Map<number, Set<number>> = new Map<number, Set<number>>();
  for (const { relation, share } of shares) {
    if (share === null || share === 0 || share === 1) continue;
    for (const side of staging.statements[relation]!.frames.slice(0, 2)) {
      const [body, ...others] = frameBodies(side);
      if (body === undefined || others.length > 0 || isThing(body) === false)
        continue;
      relations.set(
        body,
        (relations.get(body) ?? new Set<number>()).add(relation),
      );
    }
  }
  return Array.from(relations)
    .filter(([, own]): boolean => own.size > 1)
    .sort(([a], [b]): number => a - b)
    .map(([body, own]) => ({ body, statements: Int32Array.from(own) }));

  function isThing(body: number): boolean {
    if (open.has(roots[body]!) === false) return false;
    for (
      let unknown: number = roots[body]! +
      1;
      unknown < roots[body +
      1]!;
      ++unknown
    )
      if (
      open.has(unknown)
    )
      return false;
    return true;
  }
}
