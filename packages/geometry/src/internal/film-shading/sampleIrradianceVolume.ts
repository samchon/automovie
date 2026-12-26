import type {
  IAutoMovieIrradianceProbe,
  IAutoMovieSampleIrradianceVolume,
} from "@automovie/interface";

import { irradianceOf } from "./irradianceOf";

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
    !(volume.spacing > 0 && Number.isFinite(volume.spacing)) ||
    volume.counts.x < 1 ||
    volume.counts.y < 1 ||
    volume.counts.z < 1 ||
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    !Number.isFinite(point.z) ||
    !Number.isFinite(volume.min.x) ||
    !Number.isFinite(volume.min.y) ||
    !Number.isFinite(volume.min.z)
  )
    return [0, 0, 0];
  function axis(
    value: number,
    origin: number,
    count: number,
  ): [number, number, number] {
    const g: number = Math.max(
      0,
      Math.min(count - 1, (value - origin) / volume.spacing),
    );
    const low: number = Math.min(Math.floor(g), Math.max(count - 2, 0));
    return [low, Math.min(low + 1, count - 1), g - low];
  }
  const [x0, x1, fx]: [number, number, number] = axis(
    point.x,
    volume.min.x,
    volume.counts.x,
  );
  const [y0, y1, fy]: [number, number, number] = axis(
    point.y,
    volume.min.y,
    volume.counts.y,
  );
  const [z0, z1, fz]: [number, number, number] = axis(
    point.z,
    volume.min.z,
    volume.counts.z,
  );
  const sum: [number, number, number] = [0, 0, 0];
  let total: number = 0;
  for (const [i, wx] of [
    [x0, 1 - fx],
    [x1, fx],
  ] as const)
    for (const [j, wy] of [
      [y0, 1 - fy],
      [y1, fy],
    ] as const)
      for (const [k, wz] of [
        [z0, 1 - fz],
        [z1, fz],
      ] as const) {
        const weight: number = wx * wy * wz;
        const probe: IAutoMovieIrradianceProbe | undefined =
          volume.probes[i + volume.counts.x * (j + volume.counts.y * k)];
        if (weight === 0 || probe === undefined || !probe.valid) continue;
        const e: [number, number, number] = irradianceOf(probe, normal);
        sum[0] += weight * e[0];
        sum[1] += weight * e[1];
        sum[2] += weight * e[2];
        total += weight;
      }
  return total === 0
    ? [0, 0, 0]
    : [sum[0] / total, sum[1] / total, sum[2] / total];
}
