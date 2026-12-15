import { AutoMovieArchetypeEquineDraggedLoad } from "../../animals/equine/AutoMovieArchetypeEquineDraggedLoad";
import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";

/**
 * The horse's forward lean under a declared draught, for its trajectory's
 * `lean` (`AutoMovieArchetypeQuadruped.IRideTrajectory.lean`): `LEAN` degrees
 * scaled by the share of the horse's declared capacity the load's declared
 * draught takes, held through the take: the horse is under its load from the
 * first second.
 */
export function leanEquineDraggedLoadArchetype(
  draught: number,
  capacity: number,
): AutoMovieArchetypeQuadruped.RideLean {
  const share: number = Math.min(1, Math.max(0, draught / capacity));
  return (): number => AutoMovieArchetypeEquineDraggedLoad.LEAN * share;
}
