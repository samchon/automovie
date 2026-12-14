import type { IGroundImprintBounds } from "./IGroundImprintBounds";
import type { IGroundImprintStamp } from "./IGroundImprintStamp";
import type { IGroundImprintStampTree } from "./IGroundImprintStampTree";
import { groundImprintBoundsCover } from "./groundImprintBoundsCover";

/**
 * Prune disjoint boxes as in FCL's collisionRecurse in
 * include/fcl/broadphase/broadphase_dynamic_AABB_tree-inl.h at the same revision.
 * The exclusive index bound first excludes future presses, then also excludes
 * presses that cannot win against a hit. Bounds include their edges.
 */
export function findGroundImprintStamp(
  { bounds, first, children }: IGroundImprintStampTree,
  stamps: readonly IGroundImprintStamp[],
  x: number,
  z: number,
  before: number,
): number {
  if (first >= before || !groundImprintBoundsCover(bounds, x, z)) return before;
  if (children === undefined) {
    const parts: readonly IGroundImprintBounds[] | undefined = stamps[first]!.parts;
    return parts === undefined ||
      parts.some((part: IGroundImprintBounds): boolean =>
        groundImprintBoundsCover(part, x, z),
      )
      ? first
      : before;
  }
  return findGroundImprintStamp(
    children[1],
    stamps,
    x,
    z,
    findGroundImprintStamp(children[0], stamps, x, z, before),
  );
}
