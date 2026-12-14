import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreVector3,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Prepare a nearby support-plane witness for a cast that may touch the crown. */
export function raisedWitness(
  swept: AutoMovieCorePhysicsGjkTypes.ISolid,
  upward: IAutoMovieVector3,
): AutoMovieCorePhysicsGjkTypes.ISolid {
  // On the shifted hull's separating axis, every original vertex can project
  // inward by at most its displacement norm. All convex combinations obey
  // that bound too. Expand the round radius by any displacement beyond
  // rigid give, so a separating plane certifies the original swept hull.
  // Schulman et al. 2014, Sec. 4.1 and 4.2, signed distance and swept hulls.
  // https://people.eecs.berkeley.edu/~pabbeel/papers/2014-IJRR-trajopt.pdf
  const give: number = AutoMovieCoreFilmTolerance.RIGID;
  const shift: IAutoMovieVector3 = AutoMovieCoreVector3.scale(upward, give);
  const distance: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeGjk> =
    AutoMovieCorePhysics.preparePhysicalShapeGjk();
  let displacement: number = 0;
  const points: IAutoMovieVector3[] = [];
  for (const point of swept.points) {
    const shifted: IAutoMovieVector3 = AutoMovieCoreVector3.add(point, shift);
    // The engine encloses the norm directly for two point cores, including
    // rounding when the world offset is much larger than the shift.
    const bound: AutoMovieCorePhysicsGjkTypes.IBound = distance(
      { points: [point], radius: 0 },
      { points: [shifted], radius: 0 },
    );
    displacement = Math.max(displacement, bound.upper);
    points.push(shifted);
  }
  if (displacement <= give) return { points, radius: swept.radius };
  const excess: number = AutoMovieCoreMath.adjacentFloat64(
    displacement - give,
    true,
  );
  return {
    points,
    radius: AutoMovieCoreMath.adjacentFloat64(swept.radius + excess, true),
  };
}
