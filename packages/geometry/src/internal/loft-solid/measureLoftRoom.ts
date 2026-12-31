import type { ILoftComposition } from "./ILoftComposition";
import { widestLoftRoom } from "./widestLoftRoom";

/**
 * Widest gap that the children of a blend fill, as `widestLoftRoom` tells it. A blend that is
 * read many times holds it, and one that does not is walked.
 */
export function measureLoftRoom(
  { room, children, detail }: Pick<ILoftComposition.IBlend, "room" | "children" | "detail">,
): number {
  if (room !== undefined) return room;
  const coarsest = (node: ILoftComposition): number =>
    node.type === "part" ? node.solid.detail : node.children.reduce((most, child) => Math.max(most, coarsest(child)), 0);
  return widestLoftRoom(children.map((child, i) => i > 0 ? coarsest(child) : 0), detail);
}
