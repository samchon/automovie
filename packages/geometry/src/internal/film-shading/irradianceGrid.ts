import type {
  IAutoMovieFilmShading,
  IAutoMovieIrradianceVolume,
} from "@automovie/interface";

import type { AutoMovieGeometryFilmShading } from "../../render/AutoMovieGeometryFilmShading";
import { adjacentFloat64, powBinary64 } from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { prepareProbeCoordinate } from "./prepareProbeCoordinate";
import { probeSteps } from "./probeSteps";

/**
 * Count the lattice at each candidate pitch and enumerate only the final grid.
 */
export function irradianceGrid(
  probes: IAutoMovieFilmShading.IProbes,
  maxPositions: number = Infinity,
): AutoMovieGeometryFilmShading.IIrradianceGrid {
  const { min: lower, max: upper } = probes;
  const min: IAutoMovieFilmShading.IProbes["min"] = { x: lower.x, y: lower.y, z: lower.z };
  const max: IAutoMovieFilmShading.IProbes["max"] = { x: upper.x, y: upper.y, z: upper.z };
  let spacing: number = probes.spacing;
  if (spacing <= 0)
    throw new RangeError("irradiance grid spacing must be positive");
  if (maxPositions !== Infinity &&
      (!Number.isSafeInteger(maxPositions) || maxPositions < 1))
    throw new RangeError("irradiance grid capacity must be a positive safe integer");
  for (const axis of ["x", "y", "z"] as const) {
    const low: number = min[axis];
    const high: number = max[axis];
    if (low > high)
      throw new RangeError(
        `irradiance grid bounds on ${axis} must have min <= max`,
      );
  }
  function count(low: number, high: number): number {
    const steps: number = probeSteps(high, low, spacing);
    // With a capacity, even an overflowing estimate can reject this pitch.
    if (steps === Infinity && maxPositions === Infinity)
      throw new RangeError("irradiance grid span exceeds representable steps");
    const axisCount: number = Math.floor(steps + weldDistance(steps)) + 1;
    if (maxPositions === Infinity && !Number.isSafeInteger(axisCount))
      throw new RangeError("irradiance grid count is not a safe integer");
    return axisCount;
  }
  function countAxes(): IAutoMovieIrradianceVolume["counts"] {
    return {
      x: count(min.x, max.x),
      y: count(min.y, max.y),
      z: count(min.z, max.z),
    };
  }
  let counts: IAutoMovieIrradianceVolume["counts"] = countAxes();
  let total: number = counts.x * counts.y * counts.z;
  while (total > maxPositions) {
    if (spacing === Number.MAX_VALUE)
      throw new RangeError("irradiance grid cannot fit at any representable pitch");
    // An infinite volume ratio gives no usable cube root. Each axis must
    // fit the entire budget even if the other two have a single position.
    const wider: number = total === Infinity
      ? Math.max(
          probeSteps(max.x, min.x, maxPositions),
          probeSteps(max.y, min.y, maxPositions),
          probeSteps(max.z, min.z, maxPositions),
        )
      : spacing * Math.max(1.05, powBinary64(total / maxPositions, 1 / 3));
    // A subnormal pitch can round back to itself. An overflowing step may
    // still fit at the greatest representable pitch.
    spacing = wider <= spacing
      ? adjacentFloat64(spacing, true)
      : Math.min(wider, Number.MAX_VALUE);
    counts = countAxes();
    total = counts.x * counts.y * counts.z;
  }
  if (!Number.isSafeInteger(total))
    throw new RangeError("irradiance grid probe count is not a safe integer");
  // A JavaScript array length has only 32 unsigned bits.
  if (total > 0xffff_ffff)
    throw new RangeError("irradiance grid exceeds the position array length");
  const coordinate: ReturnType<typeof prepareProbeCoordinate> =
    prepareProbeCoordinate(min, spacing, counts);
  const positions: [number, number, number][] = [];
  for (let k: number = 0; k < counts.z; ++k) {
    const z: number = coordinate("z", k);
    for (let j: number = 0; j < counts.y; ++j) {
      const y: number = k === 0 ? coordinate("y", j) : positions[j * counts.x]![1];
      for (let i: number = 0; i < counts.x; ++i) {
        const x: number = k === 0 && j === 0 ? coordinate("x", i) : positions[i]![0];
        positions.push([x, y, z]);
      }
    }
  }
  return { min, spacing, counts, positions };
}
