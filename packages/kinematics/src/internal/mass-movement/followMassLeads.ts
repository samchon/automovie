import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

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
  const follow = (part: keyof IMassPoint): Vector => leads.reduce((own: Vector, lead, index): Vector => {
    const way: Vector = ways[index]![part];
    if (!level)
      return lead.level.reduce((at, direction) => V.addScaled(at, direction, V.dot(direction, V.subtract(way, at))), own);
    const { upright } = lead;
    if (!upright) return own;
    const { x, z }: Vector = level[part];
    return { x: 0, y: (V.dot(upright, way) - upright.x * x - upright.z * z) / upright.y, z: 0 };
  }, point[part]);
  return { place: follow("place"), rate: follow("rate") };
}
