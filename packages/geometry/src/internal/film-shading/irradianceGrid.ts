import type {
  IAutoMovieFilmShading,
  IAutoMovieIrradianceVolume,
} from "@automovie/interface";

import type { AutoMovieGeometryFilmShading } from "../../render/AutoMovieGeometryFilmShading";

export function irradianceGrid(
  probes: IAutoMovieFilmShading.IProbes,
): AutoMovieGeometryFilmShading.IIrradianceGrid {
  function count(low: number, high: number): number {
    return Math.floor((high - low) / probes.spacing + 1e-9) + 1;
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
