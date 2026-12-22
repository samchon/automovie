import type { IAutoMovieGarmentDeclaration, IAutoMovieVector2 } from "@automovie/interface";

import { FILM_SITE } from "../film-tolerance/FILM_SITE";
import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import type { ICutChart } from "./ICutChart";
import { cutCoordinates } from "./cutCoordinates";
import { cutLength } from "./cutLength";

/** Place an authored line on its final panel, in its authored order. */
export function cutLine(
  owner: string,
  points: readonly IAutoMovieGarmentDeclaration.Point[],
  { panel, landmarks }: ICutChart,
  mirror: boolean,
  values: ReadonlyMap<string, number>,
): IAutoMovieVector2[] {
  const drawn: IAutoMovieVector2[] = points.map(cutCoordinates(values, landmarks).point);
  const placed: IAutoMovieVector2[] = mirror ? drawn.map(({ x, y }) => ({ x: -x, y })) : drawn;
  const ring: IAutoMovieVector2[] = panel.edges.flatMap((edge) => edge.points.slice(1));
  // A point on a curved run lies off the run's sampled chords.
  for (const point of placed)
    if (!pointInPlanarRing(point, ring) && offset(point, ring) > FILM_SITE)
      throw new RangeError(`${owner} has a point outside piece ${panel.id}`);
  if (cutLength(placed) === 0) throw new RangeError(`${owner} has no extent`);
  return placed;
}

/** Distance from a point to a closed ring. */
function offset(point: IAutoMovieVector2, ring: readonly IAutoMovieVector2[]): number {
  let nearest: number = Infinity;
  for (const [i, b] of ring.entries()) {
    const a: IAutoMovieVector2 = ring[(i + ring.length - 1) % ring.length]!;
    const x: number = b.x - a.x;
    const y: number = b.y - a.y;
    const square: number = x * x + y * y;
    const t: number = square === 0 ? 0
      : Math.max(0, Math.min(1, ((point.x - a.x) * x + (point.y - a.y) * y) / square));
    nearest = Math.min(nearest, Math.hypot(point.x - a.x - x * t, point.y - a.y - y * t));
  }
  return nearest;
}
