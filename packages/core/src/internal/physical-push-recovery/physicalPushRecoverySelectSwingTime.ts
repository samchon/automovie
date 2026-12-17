import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalPushRecovery } from "../../physics/dynamics/AutoMovieCorePhysicalPushRecovery";

export function physicalPushRecoverySelectSwingTime(
  times: readonly number[],
  region: (remaining: number) => AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  accepts: (
    region: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  ) => boolean,
): AutoMovieCorePhysicalPushRecovery.ISwingTime {
  for (let i: number = 0; i < times.length - 1; ++i) {
    const time: number = times[i]!;
    const polygon = region(time);
    if (accepts(polygon)) return { time, region: polygon };
  }
  return { time: times.at(-1)!, region: undefined };
}
