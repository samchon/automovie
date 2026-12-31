import type {
  IAutoMovieIrradianceProbe,
  IAutoMovieSampleIrradianceVolume,
} from "@automovie/interface";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { accumulateIrradiance } from "./accumulateIrradiance";
import { prepareIrradianceRead } from "./prepareIrradianceRead";
import { probeSteps } from "./probeSteps";
import { sampleTinyProbeWeights } from "./sampleTinyProbeWeights";

// Three factors at least 2^-340 have a normal product (>= 2^-1020).
// A positive complement of a binary64 fraction is at least 2^-53.
const MIN_FACTOR: number = powerOfTwo(-340);

/**
 * Trilinear interpolation of valid band-2 spherical harmonic irradiance probes
 * at `point` clamped to the volume bounds. Returns `[0, 0, 0]` when no valid
 * neighbouring probe contributes or volume/query inputs are invalid.
 *
 * @reference Ramamoorthi & Hanrahan (2001), "An Efficient Representation for
 *   Irradiance Environment Maps", SIGGRAPH 2001.
 */
export function sampleIrradianceVolume(
  props: IAutoMovieSampleIrradianceVolume.IProps,
): [number, number, number] {
  const { volume, point, normal }: IAutoMovieSampleIrradianceVolume.IProps =
    props;
  if (
    volume.spacing <= 0 ||
    volume.counts.x < 1 ||
    volume.counts.y < 1 ||
    volume.counts.z < 1
  )
    return [0, 0, 0];
  const { min, spacing, counts } = volume;
  let exact: boolean = false;
  function axis(value: number, origin: number, count: number): number {
    if (value <= origin || count === 1) return 0;
    const coordinate: number = probeSteps(value, origin, spacing);
    // A rounded displacement or quotient can move a point onto a lattice
    // plane and remove the only valid neighbour. Recompute uncertain support
    // from the original operands, including a positive step rounded to zero.
    if (coordinate < MIN_FACTOR) exact = true;
    else if (coordinate <= count) {
      const nearest: number = Math.round(coordinate);
      if (
        nearest < count &&
        Math.abs(coordinate - nearest) <= 2 * Number.EPSILON * coordinate &&
        !exactNode(value, origin, spacing, nearest)
      )
        exact = true;
    }
    return Math.min(count - 1, coordinate);
  }
  const x: number = axis(point.x, min.x, counts.x);
  const y: number = axis(point.y, min.y, counts.y);
  const z: number = axis(point.z, min.z, counts.z);
  if (exact) return sampleTinyProbeWeights(props);
  if (Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(z)) {
    const probe: IAutoMovieIrradianceProbe | undefined =
      volume.probes[x + counts.x * (y + counts.y * z)];
    return probe?.valid ? prepareIrradianceRead(normal)?.(probe) ?? [0, 0, 0] : [0, 0, 0];
  }
  const x0: number = Math.floor(x), x1: number = Math.ceil(x);
  const y0: number = Math.floor(y), y1: number = Math.ceil(y);
  const z0: number = Math.floor(z), z1: number = Math.ceil(z);
  const fx: number = x - x0, fy: number = y - y0, fz: number = z - z0;
  const valid: IAutoMovieIrradianceProbe[] = [];
  const weights: number[] = [];
  let total: number = 0;
  let read: ReturnType<typeof prepareIrradianceRead> = null;
  // Match the shader's X-fastest traversal, omitting zero-weight corners.
  for (let k: number = z0; k <= z1; ++k) {
    const wz: number = k === z0 ? 1 - fz : fz;
    for (let j: number = y0; j <= y1; ++j) {
      const wy: number = j === y0 ? 1 - fy : fy;
      const base: number = counts.x * (j + counts.y * k);
      for (let i: number = x0; i <= x1; ++i) {
        const probe: IAutoMovieIrradianceProbe | undefined =
          volume.probes[base + i];
        if (probe === undefined || !probe.valid) continue;
        read ??= prepareIrradianceRead(normal);
        if (read === null) return [0, 0, 0];
        const weight: number = (i === x0 ? 1 - fx : fx) * wy * wz;
        valid.push(probe);
        weights.push(weight);
        total += weight;
      }
    }
  }
  if (read === null) return [0, 0, 0];
  if (valid.length === 1) return read(valid[0]!);
  // Normalize before applying the weights. A tiny surviving sum could
  // otherwise erase representable RGB values before the final division.
  const sum: [number, number, number] = [0, 0, 0];
  const rgb: [number, number, number] = [0, 0, 0];
  let wide: ReturnType<typeof accumulateIrradiance> = undefined;
  for (let i: number = 0; i < valid.length; ++i) {
    read(valid[i]!, rgb);
    wide = accumulateIrradiance(
      sum, wide, weights[i]! / total, rgb[0], rgb[1], rgb[2],
      i === valid.length - 1,
    );
  }
  return sum;
}

/** Prove a node without rounding either the offset or the displacement. */
function exactNode(
  value: number,
  origin: number,
  spacing: number,
  index: number,
): boolean {
  // A power-of-two index only shifts the pitch. Grid indices fit in the
  // unsigned array-index range. Other safe integer products are exact too.
  const offset: number = index * spacing;
  // An overflowing displacement cannot certify an exact node.
  if (offset === Infinity || value - origin !== offset) return false;
  if (
    (index & (index - 1)) !== 0 &&
    !(Number.isSafeInteger(spacing) && Number.isSafeInteger(offset))
  )
    return false;
  // Recover the smaller operand by subtracting the larger from the sum.
  // The FastTwoSum residual vanishes only for an exact displacement.
  return Math.abs(value) >= Math.abs(origin)
    ? value - offset === origin
    : offset + origin === value;
}
