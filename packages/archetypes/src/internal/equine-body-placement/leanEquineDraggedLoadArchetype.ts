import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";

import { AutoMovieArchetypeEquineDraggedLoad } from "../../animals/AutoMovieArchetypeEquineDraggedLoad";

export function leanEquineDraggedLoadArchetype(
  draught: number,
  capacity: number,
): AutoMovieArchetypeQuadruped.RideLean {
  const share: number = Math.min(1, Math.max(0, draught / capacity));
  return (): number => AutoMovieArchetypeEquineDraggedLoad.LEAN * share;
}
