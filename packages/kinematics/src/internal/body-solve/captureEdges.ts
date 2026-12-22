import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBodyDemand } from "./IBodyDemand";
import { supportEdges } from "./supportEdges";

/**
 * The edges that a capture point keeps while the bearings of a body change as its
 * contacts say.
 *
 * Over a pressure held at one point the capture point runs away by `exp(w t)`. A
 * body that gets its next bearings `T` seconds later can thus still come to rest
 * from the sum of `1 - e` of what bears it now and `e` of the place it must have
 * reached by then, `e = exp(-w T)`. A coming contact therefore adds the more the
 * sooner it bears, and a body whose bearings stay keeps to them alone.
 *
 * Only what comes is counted. That a bearing goes is judged when it is gone.
 *
 * @param props.points What bears the body at the time.
 * @param props.height Metres of the mass centre over the highest bearing point.
 *   The shortest pendulum runs away fastest and leaves the least to a contact.
 * @param props.changes Every later time at which a bearing comes or goes, in order.
 * @param props.bear What bears the body from such a time on, null where nothing
 *   there tells how far the body may lean.
 */
export function captureEdges({ points, height, time, changes, bear }: {
  readonly points: readonly Vector[];
  readonly height: number;
  readonly time: number;
  readonly changes: Iterable<number>;
  bear(time: number): readonly Vector[] | null;
}): readonly IBodyDemand.IEdge[] {
  const edges: readonly IBodyDemand.IEdge[] = supportEdges(points);
  const frequency: number = Math.sqrt(V.length(Gravity.down()) / height);
  const coming: { readonly share: number; readonly points: readonly Vector[] }[] = [];
  for (const change of changes) {
    const share: number = Math.exp(frequency * (time - change));
    // A contact a metre away then adds less than film resolves.
    if (share < Film.FILM_REFINEMENT) break;
    const next: readonly Vector[] | null = bear(change);
    if (!next?.length) break;
    coming.push({ share, points: next });
  }
  if (!coming.length) return edges;
  const normals: readonly Vector[] = [edges, ...coming.map((next) => supportEdges(next.points))]
    .flatMap((list) => list.map(({ normal }) => normal));
  return normals.map((normal) => {
    let now: number = reach(points, normal);
    let offset: number = now, sum: number = now;
    // Each set adds its own reach over that of the one before it.
    for (const { share, points: next } of coming) {
      const later: number = reach(next, normal);
      sum += share * (later - now);
      offset = Math.max(offset, sum);
      now = later;
    }
    return { normal, offset };
  });
}

/** How far points go along a level direction. */
function reach(points: readonly Vector[], normal: Vector): number {
  return points.reduce((most, { x, z }) => Math.max(most, normal.x * x + normal.z * z), -Infinity);
}
