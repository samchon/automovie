import type {
  IAutoMovieConstructionPortLoop,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import type { IHumanBreastProjectionParams } from "./IHumanBreastProjectionParams";

/**
 * Sample a scalar field on the trunk chart into a bicubic B-spline relief net
 * over the port loop's window expanded by `margin` plus three zero-boundary
 * control rings.
 *
 * Mathematical basis (`Source`: Lyche & Schumaker / de Boor cubic B-spline
 * quasi-interpolation):
 * - Applying the 1D stencil `[-1/6, 8/6, -1/6]` in tensor product at Greville
 *   abscissae reproduces every bicubic polynomial exactly while retaining
 *   local support and C2 continuity.
 * - Zeroing the three outer rings guarantees C2 vanishing height, slope, and
 *   curvature across the relief window boundary.
 *
 * @param name Relief identifier.
 * @param loop Port loop defining the chart bounding window.
 * @param field Scalar height evaluator `(stationMm, phaseRad) => heightMm`.
 * @param gridSpacing Injectable station and phase grid spacing.
 * @param margin Positive outer fade margin share.
 * @param floorMm Optional lower station clamp (defaults to `-Infinity`).
 * @returns Populated `IAutoMovieLoftRelief` with default axis `[1, 0, 0]`.
 */
export function buildHumanBreastProjectionNet(
  name: string,
  loop: IAutoMovieConstructionPortLoop,
  field: (stationMm: number, phaseRad: number) => number,
  gridSpacing: Pick<IHumanBreastProjectionParams, "netStationMm" | "netPhaseRad">,
  margin: number,
  floorMm: number = -Infinity,
): IAutoMovieLoftRelief {
  if (gridSpacing.netStationMm <= 0 || gridSpacing.netPhaseRad <= 0)
    throw new Error("breast projection net spacings must be positive");
  if (margin <= 0)
    throw new Error("breast projection net margin must be positive");

  const most: number = Math.max(...(loop.shape ?? [1])) * (1 + margin);
  const s0: number = loop.centre.station * 1000;
  const t0: number = loop.centre.phase;
  const ds: number = loop.semi.stationMetres * 1000 * most;
  const dt: number = loop.semi.phaseRadians * most;
  const stations: IAutoMovieLoftRelief.IRange = {
    start: Math.max(floorMm, s0 - ds - 3 * gridSpacing.netStationMm),
    end: s0 + ds + 3 * gridSpacing.netStationMm,
  };
  const phases: IAutoMovieLoftRelief.IRange = {
    start: t0 - dt - 3 * gridSpacing.netPhaseRad,
    end: t0 + dt + 3 * gridSpacing.netPhaseRad,
  };
  const rows: number =
    Math.ceil((stations.end - stations.start) / gridSpacing.netStationMm) + 3;
  const columns: number =
    Math.ceil((phases.end - phases.start) / gridSpacing.netPhaseRad) + 3;

  function at(k: number, l: number): number {
    return field(
      stations.start + ((k - 1) / (rows - 3)) * (stations.end - stations.start),
      phases.start + ((l - 1) / (columns - 3)) * (phases.end - phases.start),
    );
  }

  const weights: readonly number[] = [-1 / 6, 8 / 6, -1 / 6];
  const heights: number[] = [];
  for (let k: number = 0; k < rows; ++k)
    for (let l: number = 0; l < columns; ++l) {
      if (k < 3 || l < 3 || k >= rows - 3 || l >= columns - 3) {
        heights.push(0);
        continue;
      }
      let h: number = 0;
      for (let i: number = -1; i <= 1; ++i)
        for (let j: number = -1; j <= 1; ++j)
          h += weights[i + 1]! * weights[j + 1]! * at(k + i, l + j);
      heights.push(h);
    }
  return { name, stations, phases, axis: [1, 0, 0], rows, columns, heights };
}
