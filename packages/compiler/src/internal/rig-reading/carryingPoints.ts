import type {
  IAutoMovieRigSiteOnLoose,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The points of a flat mesh that carry a place, with weights that sum to 1. All lie in the
 * plane of `x` and `z`.
 *
 * Their weighted mean is the place itself inside of the mesh, and outside of it the
 * nearest place of the mesh.
 */
export function carryingPoints(
  points: readonly IAutoMovieVector3[],
  triangles: Uint32Array,
  place: IAutoMovieVector3,
): readonly IAutoMovieRigSiteOnLoose.IPoint[] {
  let least: number = Infinity;
  let best: readonly IAutoMovieRigSiteOnLoose.IPoint[] = [];
  for (let first: number = 0; first < triangles.length; first += 3) {
    const corners: readonly number[] = [
      triangles[first]!,
      triangles[first + 1]!,
      triangles[first + 2]!,
    ];
    const [a, b, c] = corners.map(
      (corner) => points[corner]!,
    ) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
    const whole: number = across(a, b, c);
    const shares: readonly number[] = [
      across(place, b, c) / whole,
      across(a, place, c) / whole,
      across(a, b, place) / whole,
    ];
    if (shares.every((share) => share >= 0))
      return carried(corners.map((
      index,
      corner,
    ) => ({ index, weight: shares[corner]! })));
    for (const [from, to] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ] as const) {
      const [p, q] = [points[corners[from]!]!, points[corners[to]!]!];
      const [x, z] = [q.x - p.x, q.z - p.z];
      const share: number = Math.min(
        1,
        Math.max(
          0,
          ((place.x - p.x) * x + (place.z - p.z) * z) / (x * x + z * z),
        ),
      );
      const far: number = (p.x + share * x -
        place.x) ** 2 +
        (p.z + share * z -
        place.z) ** 2;
      if (far >= least) continue;
      least = far;
      best =
        carried([{ index: corners[from]!, weight: 1 - share }, { index: corners[to]!, weight: share }]);
    }
  }
  return best;
}

function carried(
  points: readonly IAutoMovieRigSiteOnLoose.IPoint[],
): readonly IAutoMovieRigSiteOnLoose.IPoint[] {
  return points.filter(({ weight }) => weight > 0);
}

/** Twice the area of a triangle, with the sign of its way around. */
function across(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): number {
  return (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
}
