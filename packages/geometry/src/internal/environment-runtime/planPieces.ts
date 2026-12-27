import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import { squareOf } from "../scalar-arithmetic/squareOf";

/**
 * Cut a plan into convex pieces, one where it is convex itself.
 *
 * @param tell Hears of rings that cross, whose parts are then cut. Absent where who reads their
 *   statement tells it.
 * @throws {RangeError} Where the plan encloses no area.
 */
export function planPieces(
  ring: IAutoMovieVector3[], holes: IAutoMovieVector3[][] = [], label: string = "plan",
  tell?: (reason: string) => void,
): IAutoMovieVector3[][] {
  const project = (p: IAutoMovieVector3): IAutoMovieVector2 => ({
    x: p.x,
    y: p.z,
  });
  const result = triangulatePlanarParts(
    ring.map(project),
    holes.map((h) => h.map(project)),
    label,
  );
  if (!result.success) {
    const { reason } = result.errors[0]!;
    if (!result.value.length) throw new RangeError(reason);
    tell?.(reason);
  }
  const input: IAutoMovieVector3[] = [...ring, ...holes.flat()];
  return result.value.flatMap((
    { points: plan, sourceIndices, rings, triangles },
  ) => {
    const points: IAutoMovieVector3[] = result.success
      ? sourceIndices.map((i) => input[i]!)
      : plan.map(lift);
    if (rings.length === 1 && points.every((a, i) => {
      const b = points[(i + 1) % points.length]!;
      const c = points[(i + 2) % points.length]!;
      return (b.x - a.x) * (c.z - b.z) >= (b.z - a.z) * (c.x - b.x);
    })) return [points];
    const pieces: IAutoMovieVector3[][] = [];
    for (let i = 0; i < triangles.length; i += 3)
      pieces.push(triangles.slice(i, i + 3).map((j) => points[j]!));
    return pieces;
  });

  /** Give a corner of a part the height of the nearest side. It is a stated corner or lies where two sides meet. */
  function lift({ x, y: z }: IAutoMovieVector2): IAutoMovieVector3 {
    let near: number = Infinity;
    let y: number = 0;
    for (const loop of [ring, ...holes])
      for (const [i, a] of loop.entries()) {
        const b: IAutoMovieVector3 = loop[(i + 1) % loop.length]!;
        const dx: number = b.x - a.x;
        const dz: number = b.z - a.z;
        const square: number = dx * dx + dz * dz;
        const share: number = square === 0
          ? 0
          : Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / square));
        const away: number = squareOf(a.x + share * dx - x) +
          squareOf(a.z + share * dz - z);
        if (away >= near) continue;
        near = away;
        y = a.y + share * (b.y - a.y);
      }
    return { x, y, z };
  }
}
