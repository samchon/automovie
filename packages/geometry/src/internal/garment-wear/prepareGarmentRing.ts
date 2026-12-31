import type {
  IAutoMovieGarmentRing,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as V from "../vectors/vector3";
import type { IGarmentRing } from "./IGarmentRing";

/**
 * Prepare a part of a wearer, or null where its curve goes round no line.
 *
 * A bend of the line is spread over the sections beside it, as far as the part is thick. So the
 * sections of a bent limb do not cross within it.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): sections square to a limb, with the bend spread beside the joint
 */
export function prepareGarmentRing(
  { points, line: given, front }: IAutoMovieGarmentRing,
): IGarmentRing | null {
  const line: IAutoMovieVector3[] = [];
  for (const point of given)
    if (!line.length || V.distance(line.at(-1)!, point) > 0) line.push(point);
  if (points.length < 3 || line.length < 2) return null;
  const starts: number[] = [0];
  const ways: IAutoMovieVector3[] = [];
  for (let i: number = 1; i < line.length; ++i) {
    const way: IAutoMovieVector3 = V.subtract(line[i]!, line[i - 1]!);
    const along: number = starts[i - 1]! + V.length(way);
    // Detect overflow of the accumulated line length before normalizing the edge.
    if (along === Infinity) return null;
    starts.push(along);
    ways.push(V.normalize(way));
  }
  const total: number = starts.at(-1)!;
  const middle: IAutoMovieVector3 = V.scale(
    points.reduce((sum, point) => V.add(sum, point)),
    1 / points.length,
  );
  const zero: number = measure(middle, false).along;
  const radius: number = points.reduce((sum, point) => sum + measure(point, false).distance, 0) /
    points.length;
  // Detect overflow of the far end of the spread used by frame.
  if (radius <= 0 || radius + total === Infinity) return null;

  return {
    points,
    line,
    radius,
    nearest: (point, beyond) => {
      const { distance, along } = measure(point, beyond);
      return { distance, level: along - zero, inside: Math.max(0, Math.min(along, total - along)) };
    },
    frame: (level) => {
      const at: number = level + zero;
      const spread: IAutoMovieVector3 = V.subtract(place(at + radius), place(at - radius));
      // A line that is folded back on itself has no mean way there, so its own way counts.
      const along: IAutoMovieVector3 = V.length(spread) > 0 ? V.normalize(spread) : ways[segmentOf(at)]!;
      let ahead = square(front, along);
      if (ahead === null) {
        for (const point of points) {
          ahead = square(V.subtract(point, middle), along);
          if (ahead !== null) break;
        }
      }
      // A section may collapse onto the tangent of a different segment.
      // Use the least aligned coordinate axis to complete that frame.
      if (ahead === null) {
        const x = Math.abs(along.x);
        const y = Math.abs(along.y);
        const z = Math.abs(along.z);
        ahead = square(x <= y && x <= z ? { x: 1, y: 0, z: 0 } :
          y <= z ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 }, along)!;
      }
      return { origin: place(at), along, side: V.cross(along, ahead), front: ahead };
    },
  };

  function measure(
    point: IAutoMovieVector3,
    beyond: boolean,
  ): { distance: number; along: number } {
    let best: { distance: number; along: number } = {
      distance: Infinity,
      along: 0,
    };
    for (const [i, way] of ways.entries()) {
      const free: number = V.dot(V.subtract(point, line[i]!), way);
      const least: number = beyond && i === 0 ? -Infinity : 0;
      const most: number = beyond && i === ways.length - 1
        ? Infinity
        : starts[i + 1]! - starts[i]!;
      const step: number = Math.max(least, Math.min(most, free));
      const distance: number = V.distance(
        point,
        V.addScaled(line[i]!, way, step),
      );
      if (distance < best.distance)
        best = { distance, along: starts[i]! + step };
    }
    return best;
  }
  function segmentOf(along: number): number {
    let low = 0;
    let high = ways.length;
    while (high - low > 1) {
      const mid = low + Math.floor((high - low) / 2);
      if (starts[mid]! <= along) low = mid;
      else high = mid;
    }
    return low;
  }
  function place(along: number): IAutoMovieVector3 {
    const i: number = segmentOf(along);
    return V.addScaled(line[i]!, ways[i]!, along - starts[i]!);
  }
}

/** The unit part of a direction that is square to a unit way, or null for one that runs along it. */
function square(
  direction: IAutoMovieVector3,
  along: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  const rest: IAutoMovieVector3 = V.addScaled(
    direction,
    along,
    -V.dot(direction, along),
  );
  return V.length(rest) > Number.EPSILON * V.length(direction)
    ? V.normalize(rest)
    : null;
}
