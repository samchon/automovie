import type { IGroundImprintBounds } from "./IGroundImprintBounds";
import type { IGroundImprintStamp } from "./IGroundImprintStamp";
import { groundImprintBoundsOverlap } from "./groundImprintBoundsOverlap";

/** Use the decomposed interiors when an outline is concave. */
export function groundImprintStampOverlaps(
  stamp: IGroundImprintStamp,
  bounds: IGroundImprintBounds,
  parts: readonly IGroundImprintBounds[] | undefined,
): boolean {
  if (!groundImprintBoundsOverlap(stamp.bounds, bounds)) return false;
  if (stamp.parts === undefined && parts === undefined) return true;
  const prior: readonly IGroundImprintBounds[] = stamp.parts ?? [stamp.bounds];
  const next: readonly IGroundImprintBounds[] = parts ?? [bounds];
  return prior.some(
    (a: IGroundImprintBounds): boolean =>
      next.some((b: IGroundImprintBounds): boolean =>
        groundImprintBoundsOverlap(a, b),
      ),
  );
}
