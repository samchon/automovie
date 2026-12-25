import type {
  IAutoMovieFilmShading,
  IAutoMovieIrradianceVolume,
} from "@automovie/interface";

import type { AutoMovieGeometryFilmShading } from "../../render/AutoMovieGeometryFilmShading";
import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Regular 3D Cartesian lattice of irradiance probe positions covering `[min, max]`
 * at uniform spacing `spacing` metres.
 *
 * @reference Ramamoorthi & Hanrahan (2001), "An Efficient Representation for
 *   Irradiance Environment Maps", SIGGRAPH 2001 (spatial probe lattice for
 *   band-2 spherical harmonic irradiance volumes).
 */
export function irradianceGrid(
  probes: IAutoMovieFilmShading.IProbes,
): AutoMovieGeometryFilmShading.IIrradianceGrid {
  if (!(probes.spacing > 0 && Number.isFinite(probes.spacing)))
    throw new RangeError("irradiance grid spacing must be positive and finite");
  for (const axis of ["x", "y", "z"] as const) {
    const low: number = probes.min[axis];
    const high: number = probes.max[axis];
    if (!(Number.isFinite(low) && Number.isFinite(high) && low <= high))
      throw new RangeError(
        `irradiance grid bounds on ${axis} must be finite with min <= max`,
      );
  }
  function count(low: number, high: number): number {
    const steps: number = (high - low) / probes.spacing;
    if (!Number.isFinite(steps))
      throw new RangeError("irradiance grid span exceeds representable steps");
    // Rounding can keep a whole number of steps from being whole.
    const axisCount: number = Math.floor(steps + weldDistance(steps)) + 1;
    if (!Number.isSafeInteger(axisCount) || axisCount < 1)
      throw new RangeError("irradiance grid count is not a safe integer");
    return axisCount;
  }
  const counts: IAutoMovieIrradianceVolume["counts"] = {
    x: count(probes.min.x, probes.max.x),
    y: count(probes.min.y, probes.max.y),
    z: count(probes.min.z, probes.max.z),
  };
  const total: number = counts.x * counts.y * counts.z;
  if (!Number.isSafeInteger(total))
    throw new RangeError("irradiance grid probe count is not a safe integer");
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
