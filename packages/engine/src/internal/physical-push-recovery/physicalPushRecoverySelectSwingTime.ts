import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalPushRecovery } from "../../physics/AutoMovieEnginePhysicalPushRecovery";

export function physicalPushRecoverySelectSwingTime(
  times: readonly number[],
  region: (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  accepts: (region: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[]) => boolean,
): AutoMovieEnginePhysicalPushRecovery.ISwingTime {
  for (let i: number = 0; i < times.length - 1; ++i) {
    const time: number = times[i]!;
    const polygon = region(time);
    if (accepts(polygon)) return { time, region: polygon };
  }
  return { time: times.at(-1)!, region: undefined };
}
