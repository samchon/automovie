import type {
  IAutoMovieFilmShading,
  IAutoMovieIrradianceVolume,
} from "@automovie/interface";

import type { AutoMovieGeometryFilmShading } from "../../render/AutoMovieGeometryFilmShading";
import { weldDistance } from "../mesh-topology/weldDistance";

export function irradianceGrid(
  probes: IAutoMovieFilmShading.IProbes,
): AutoMovieGeometryFilmShading.IIrradianceGrid {
  function count(low: number, high: number): number {
    const steps: number = (high - low) / probes.spacing;
    // Rounding can keep a whole number of steps from being whole.
    return Math.floor(steps + weldDistance(steps)) + 1;
  }
  const counts: IAutoMovieIrradianceVolume["counts"] = {
    x: count(probes.min.x, probes.max.x),
    y: count(probes.min.y, probes.max.y),
    z: count(probes.min.z, probes.max.z),
  };
  const positions: [number, number, number][] = [];
  for (let k: number = 0; k < counts.z; ++k)
    for (let j: number = 0; j < counts.y; ++j)
      for (let i: number = 0; i < counts.x; ++i)
        positions.push([
          probes.min.x + i * probes.spacing,
          probes.min.y + j * probes.spacing,
          probes.min.z + k * probes.spacing,
        ]);
  return {
    min: { ...probes.min },
    spacing: probes.spacing,
    counts,
    positions,
  };
}
