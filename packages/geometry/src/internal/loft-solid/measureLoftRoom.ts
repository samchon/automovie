import type { ILoftComposition } from "./ILoftComposition";
import { LOFT_ROOM } from "./LOFT_ROOM";

/**
 * Widest gap between skins facing each other that the children of a union or a
 * difference fill, in the cells of its coarsest later child.
 */
export function measureLoftRoom(
  { room, children }: Pick<ILoftComposition.IBlend, "room" | "children">,
): number {
  if (room !== undefined) return room;
  let coarsest: number = 0;
  const visit = (node: ILoftComposition): void => {
    if (node.type === "part") coarsest = Math.max(coarsest, node.solid.detail);
    else node.children.forEach(visit);
  };
  // Each child after the first joins what the ones before it make, over the finer cells of both.
  children.slice(1).forEach(visit);
  return 2 * LOFT_ROOM * coarsest;
}
