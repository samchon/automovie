import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMassLed } from "./IMassLed";
import type { IMassPoint } from "./IMassPoint";

/**
 * Bring a level place, or a height, to what contacts without a joint to the root settle of it.
 *
 * @param point The place as everything else gives it. It stays along the directions that they leave free.
 * @param ways Where each of them has the mass, from the same origin.
 * @param level The level place for a height, or `null` for the level place itself.
 */
export function followMassLeads(
  leads: readonly Pick<IMassLed, "level" | "upright">[],
  point: IMassPoint,
  ways: readonly IMassPoint[],
  level: IMassPoint | null,
): IMassPoint {
  // Strongest last. Once a row is met only its perpendicular remains free.
  let held: IAutoMovieVector3 | undefined;
  let answer = point;
  for (let index = leads.length - 1; index >= 0; --index) {
    const { upright, level: directions } = leads[index]!;
    const way = ways[index]!;
    if (level) {
      if (!upright) continue;
      const raise = (part: keyof IMassPoint): IAutoMovieVector3 => ({
        x: 0,
        y: (AutoMovieGeometryVector3.dot(upright, way[part]) - upright.x * level[part].x - upright.z * level[part].z) / upright.y,
        z: 0,
      });
      return { place: raise("place"), rate: raise("rate") };
    }
    for (const direction of directions) {
      const free = held ? { x: -held.z, y: 0, z: held.x } : direction;
      const gain = AutoMovieGeometryVector3.dot(direction, free);
      if (Math.abs(gain) <= 64 * Number.EPSILON) continue;
      const move = (part: keyof IMassPoint): IAutoMovieVector3 =>
        AutoMovieGeometryVector3.addScaled(
          answer[part],
          free,
          AutoMovieGeometryVector3.dot(direction, AutoMovieGeometryVector3.subtract(way[part], answer[part])) / gain,
        );
      answer = { place: move("place"), rate: move("rate") };
      if (held) return answer;
      held = direction;
    }
  }
  return answer;
}
