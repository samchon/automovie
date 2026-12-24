import type {
  IAutoMovieInstanceSetLayout,
  IAutoMovieInstanceSetPlacement,
  IAutoMovieVector3,
  IAutoMovieWorldRoute,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";

const seededValue = AutoMovieGeometryMath.seededValue;

/**
 * Prepare a route member's ground-plan point, spaced by arc length and jittered
 * sideways. A lone member of a route without length stands on its point.
 */
export function prepareRoutePoint(
  instanceSet: IAutoMovieInstanceSetPlacement,
  layout: Extract<IAutoMovieInstanceSetLayout, { kind: "along-route" }>,
): (slot: number) => IAutoMovieVector3 {
  const route: IAutoMovieWorldRoute | null = instanceSet.route;
  const [first, ...others] = route?.id === layout.route ? route.waypoints : [];
  if (
    instanceSet.count === 1 && first !== undefined &&
    others.every(({ x, z }): boolean => x === first.x && z === first.z)
  ) return (): IAutoMovieVector3 => ({ x: first.x, y: 0, z: first.z });
  if (route === null || route.id !== layout.route || route.waypoints.length < 2) return (): never => {
    throw new Error(
      `Instance set "${instanceSet.id}" references unavailable route "${layout.route}".`,
    );
  };
  const segments = route.waypoints.slice(1).map((right, index) => {
    const left = route.waypoints[index]!;
    const dx = right.x - left.x;
    const dz = right.z - left.z;
    return { left, dx, dz, length: Math.hypot(dx, dz) };
  });
  const total = segments.reduce((sum, segment) => sum + segment.length, 0);
  if (total <= 0) return (): never => {
    throw new RangeError(
      `Instance set "${instanceSet.id}" route "${layout.route}" must have non-zero length.`,
    );
  };
  const prefix = segments.slice(0, -1);
  const last = segments.at(-1)!;
  return (slot) => {
    let remaining = ((slot + 0.5) / instanceSet.count) * total;
    let segment = last;
    for (const candidate of prefix) {
      if (remaining <= candidate.length) {
        segment = candidate;
        break;
      }
      remaining -= candidate.length;
    }
    const { left, dx, dz, length } = segment;
    const ratio = Math.min(1, remaining / length);
    const jitter =
      (seededValue(instanceSet.seed, slot, 0x6a697474) * 2 - 1) *
      layout.lateralJitter;
    return {
      x: left.x + dx * ratio - (dz / length) * jitter,
      y: 0,
      z: left.z + dz * ratio + (dx / length) * jitter,
    };
  };
}
