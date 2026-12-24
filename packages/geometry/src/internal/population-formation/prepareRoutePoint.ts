import type {
  IAutoMoviePopulationLayoutAlongRoute,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import type { PopulationPointReader } from "./PopulationPointReader";
import { preparePopulationFrame } from "./preparePopulationFrame";

/**
 * Prepare the places along a route: spaced by its length, moved sideways by the
 * seed and brought from the world into the frame of the population. The members
 * of a route without length stand on its point, and one that the population does
 * not carry has no place.
 */
export function prepareRoutePoint(
  population: IAutoMoviePopulationPlacement,
  layout: IAutoMoviePopulationLayoutAlongRoute,
): PopulationPointReader {
  const waypoints =
    population.routes?.find(({ id }): boolean => id === layout.route)
      ?.waypoints ?? [];
  const [first] = waypoints;
  if (first === undefined) return (): null => null;
  const { local } = preparePopulationFrame(population);
  const segments = waypoints.slice(1).map((right, index) => {
    const left = waypoints[index]!;
    const dx: number = right.x - left.x;
    const dz: number = right.z - left.z;
    return { left, dx, dz, length: Math.hypot(dx, dz) };
  }).filter(({ length }): boolean => length > 0);
  const last = segments.at(-1);
  if (last === undefined)
    return (): IAutoMovieVector3 => local(first);
  const total: number = segments.reduce(
    (sum, { length }): number => sum + length,
    0,
  );
  const prefix = segments.slice(0, -1);
  return (slot): IAutoMovieVector3 => {
    let remaining: number = ((slot + 0.5) / population.count) * total;
    let segment = last;
    for (const candidate of prefix) {
      if (remaining <= candidate.length) {
        segment = candidate;
        break;
      }
      remaining -= candidate.length;
    }
    const { left, dx, dz, length } = segment;
    const ratio: number = Math.min(1, remaining / length);
    const jitter: number =
      (seededValue(population.seed, slot, 0x6a697474) * 2 - 1) *
      layout.lateralJitter;
    return local({
      x: left.x + dx * ratio - (dz / length) * jitter,
      z: left.z + dz * ratio + (dx / length) * jitter,
    });
  };
}
