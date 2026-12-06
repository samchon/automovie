import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

import { HUMAN_F1_BREAST_PROJECTION_MARGIN } from "./HUMAN_F1_BREAST_PROJECTION_MARGIN";
import { humanF1BreastProjectionSmoother } from "./humanF1BreastProjectionSmoother";

/**
 * The loop's fade on the trunk's chart: 1 on and inside the loop, 0 beyond `1 + MARGIN` of its radius at each clock, the quintic
 * smoothstep between, C2 since the loop's radius is the periodic cubic through its column shares.
 */
export function humanF1BreastProjectionWindow(
  loop: IAutoMovieConstructionPortLoop,
  margin: number = HUMAN_F1_BREAST_PROJECTION_MARGIN,
): (s: number, t: number) => number {
  const s0: number = loop.centre.station * 1000;
  const t0: number = loop.centre.phase;
  const as: number = loop.semi.stationMetres * 1000;
  const at: number = loop.sense * loop.semi.phaseRadians;
  const share: (c: number) => number =
    loop.shape === undefined
      ? (): number => 1
      : AutoMovieEngineNaturalSpline.periodic(loop.shape);
  return (s: number, t: number): number => {
    const x: number = (s - s0) / as;
    const y: number = (t - t0) / at;
    const rho: number = Math.hypot(x, y) / share(Math.atan2(y, x));
    if (rho <= 1) return 1;
    if (rho >= 1 + margin) return 0;
    return 1 - humanF1BreastProjectionSmoother((rho - 1) / margin);
  };
}
