import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { weldDistance } from "../mesh-topology/weldDistance";
import {
  add,
  addScaled,
  cross,
  distance,
  dot,
  length,
  normalize,
  subtract,
} from "../vectors/vector3";
import type { IMitredRing } from "./IMitredRing";
import { mitreSlide } from "./mitreSlide";

/**
 * Lay an outline round every point of a route, with mitred corners.
 *
 * The first axis of the outline is `up × way` and the second one points up, both on the first stretch.
 * From one stretch to the next the axes take the least turn. Its plane halves the turn, so
 * both stretches meet the corner in one outline and keep their whole section.
 *
 * @param up Direction of the second axis as far as it is square to the first stretch.
 * @param reversed Hears of each point at which the route turns back so sharply that the corner
 *   would be longer than a stretch. The outline then stands square to the stretch before it.
 */
export function mitreRings(
  route: readonly IAutoMovieVector3[], outline: readonly IAutoMovieVector2[], up?: IAutoMovieVector3,
  reversed: (index: number) => void = () => {},
  coincident?: (previous: number, index: number) => void,
): IMitredRing[] {
  const near: number = placeWeldDistance(route);
  // A point that repeats the one before it gives no direction.
  const kept: number[] = [];
  for (const [i, point] of route.entries())
    if (kept.length === 0 || distance(route[kept.at(-1)!]!, point) > near)
      kept.push(i);
    else coincident?.(kept.at(-1)!, i);
  if (kept.length < 2) return [];
  const ways: IAutoMovieVector3[] = kept.slice(1).map((at, i) =>
    normalize(subtract(route[at]!, route[kept[i]!]!)),
  );
  let way: IAutoMovieVector3 = ways[0]!;
  let x: IAutoMovieVector3 = normalize(firstAxis(way, up));
  let along: number = 0;
  return kept.map((at, i): IMitredRing => {
    const origin: IAutoMovieVector3 = route[at]!;
    const before: number = i === 0 ? 0 : distance(route[kept[i - 1]!]!, origin);
    along += before;
    const y: IAutoMovieVector3 = cross(way, x);
    const frame = { origin, x, y, normal: way };
    const next: IAutoMovieVector3 | undefined = i === 0 ? undefined : ways[i];
    const flat: IAutoMovieVector3[] = outline.map((point) => addScaled(addScaled({ x: 0, y: 0, z: 0 }, x, point.x), y, point.y));
    let corners: readonly IAutoMovieVector3[] = flat;
    if (next) {
      const sum: IAutoMovieVector3 = add(way, next);
      const share: number = dot(way, sum);
      const slides: number[] = flat.map((point) => mitreSlide(point, way, next));
      if (
        share > 0 && Math.max(...slides.map(Math.abs)) <= Math.min(before, distance(origin, route[kept[i + 1]!]!))
      )
        corners = flat.map((point, k) => addScaled(point, way, slides[k]!));
      else reversed(at);
      // The least turn from one way to the next, which leaves the axis square to both where it is.
      x = share > 0 ? normalize(addScaled(x, sum, -dot(x, next) / share)) : x;
      way = next;
    }
    return { frame, along, points: corners.map((point) => add(origin, point)) };
  });
}

/** `up × way`, with `+Y` for `up` or `+X` for a way that is nearly upright where none stands square to the way. */
function firstAxis(
  way: IAutoMovieVector3,
  up?: IAutoMovieVector3,
): IAutoMovieVector3 {
  const stated: IAutoMovieVector3 | undefined = up && cross(up, way);
  // An `up` along the way gives no side.
  if (up && stated && length(stated) > weldDistance(length(up))) return stated;
  return cross(
    Math.abs(way.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 },
    way,
  );
}
