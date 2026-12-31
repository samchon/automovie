import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

/**
 * Find the last link that all links have in common which hold points of a loose part: what
 * moves it moves the whole part.
 *
 * @returns The place of the link in the order, -1 when nothing holds the part, `null` when that
 *   cannot be told because of a fault that is named elsewhere.
 */
export function findHoldingLink(
  { rig, names, links, places, whole }: AutoMovieGeometryRigReadingOperations.IRigLayout,
  id: string,
): number | null {
  const found = names.frames.get(id);
  const part = found?.kind === "loose" ? rig.loose![found.index]! : null;
  if (whole === false || part === null || part.type === "joints") return null;
  let common: number = -1;
  for (const { link, points } of part.fixed) {
    const holder = names.frames.get(link);
    if (holder?.kind !== "link") return null;
    if (points.length === 0) continue;
    let other: number = places[holder.index]!;
    if (common < 0) common = other;
    // A parent stands before its children, so the later one of both is never above the other.
    while (common !== other)
      if (common > other) common = links[common]!.parent;
      else other = links[other]!.parent;
  }
  return common;
}
