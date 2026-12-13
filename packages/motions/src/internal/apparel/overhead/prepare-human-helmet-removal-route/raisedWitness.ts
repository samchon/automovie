import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Prepare a nearby support-plane witness for a cast that may touch the crown. */
export function raisedWitness(
  swept: AutoMovieEnginePhysicsGjkTypes.ISolid,
  upward: IAutoMovieVector3,
): AutoMovieEnginePhysicsGjkTypes.ISolid {
  // On the shifted hull's separating axis, every original vertex can project
  // inward by at most its displacement norm. All convex combinations obey
  // that bound too. Expand the round radius by any displacement beyond
  // rigid give, so a separating plane certifies the original swept hull.
  // Schulman et al. 2014, Sec. 4.1 and 4.2, signed distance and swept hulls.
  // https://people.eecs.berkeley.edu/~pabbeel/papers/2014-IJRR-trajopt.pdf
  const give: number = AutoMovieEngineFilmTolerance.RIGID;
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    upward,
    give,
  );
  const distance: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
    AutoMovieEnginePhysics.preparePhysicalShapeGjk();
  let displacement: number = 0;
  const points: IAutoMovieVector3[] = [];
  for (const point of swept.points) {
    const shifted: IAutoMovieVector3 = AutoMovieEngineVector3.add(point, shift);
    // The engine encloses the norm directly for two point cores, including
    // rounding when the world offset is much larger than the shift.
    const bound: AutoMovieEnginePhysicsGjkTypes.IBound = distance(
      { points: [point], radius: 0 },
      { points: [shifted], radius: 0 },
    );
    displacement = Math.max(displacement, bound.upper);
    points.push(shifted);
  }
  if (displacement <= give) return { points, radius: swept.radius };
  const excess: number = AutoMovieEngineMath.adjacentFloat64(displacement - give, true);
  return {
    points,
    radius: AutoMovieEngineMath.adjacentFloat64(swept.radius + excess, true),
  };
}
