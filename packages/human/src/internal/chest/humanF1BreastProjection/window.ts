import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

import { smoother } from "./smoother";
import { MARGIN } from "./MARGIN";

/*
 * The loop's fade on the trunk's chart: 1 on and inside the loop, 0 beyond `1 + MARGIN` of its radius at each clock, the quintic
 * smoothstep between, C2 since the loop's radius is the periodic cubic through its column shares.
 */
export function window(
  loop: IAutoMovieConstructionPortLoop,
  margin: number = MARGIN,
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
    return 1 - smoother((rho - 1) / margin);
  };
}
