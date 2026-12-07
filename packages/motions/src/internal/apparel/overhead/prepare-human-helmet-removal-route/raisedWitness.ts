import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Prepare a nearby support-plane witness for a cast that may touch the crown. */
export function raisedWitness(
  swept: AutoMovieEnginePhysicsGjkTypes.ISolid,
  upward: IAutoMovieVector3,
): AutoMovieEnginePhysicsGjkTypes.ISolid | null {
  // On the shifted hull's separating axis, every original vertex can project
  // inward by at most its displacement norm. All convex combinations obey
  // that bound too, with the same round radius. The shell's full swept hull
  // therefore needs less than RIGID metres of translation to reach the plane.
  // Schulman et al. 2014, Sec. 4.1 and 4.2, signed distance and swept hulls.
  // https://people.eecs.berkeley.edu/~pabbeel/papers/2014-IJRR-trajopt.pdf
  const half: number = AutoMovieEngineFilmTolerance.RIGID / 2;
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    upward,
    half / 2,
  );
  const points: IAutoMovieVector3[] = [];
  for (const point of swept.points) {
    const shifted: IAutoMovieVector3 = AutoMovieEngineVector3.add(point, shift);
    // Check the represented displacement. Even with subtraction rounding,
    // sqrt(3) times half leaves room strictly inside the original tolerance.
    if (!(
      Math.abs(shifted.x - point.x) <= half &&
      Math.abs(shifted.y - point.y) <= half &&
      Math.abs(shifted.z - point.z) <= half
    )) return null;
    points.push(shifted);
  }
  return { points, radius: swept.radius };
}
