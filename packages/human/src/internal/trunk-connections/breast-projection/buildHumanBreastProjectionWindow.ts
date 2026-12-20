import {
  AutoMovieGeometryMotionSampling,
  AutoMovieGeometryNaturalSpline,
} from "@automovie/geometry";
import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

const smoothstep: (t: number) => number =
  AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;

/**
 * Construct a C2 radial fade window on the trunk chart about a port loop:
 * equal to `1` on and inside the loop (`rho <= 1`), `0` beyond `1 + margin`,
 * and quintic smoothstep between (`Derived`).
 *
 * @param loop Port loop in the trunk chart.
 * @param margin Positive fade width as a share of loop radius at each clock.
 * @returns Evaluator `(stationMm, phaseRad) => weight in [0, 1]`.
 */
export function buildHumanBreastProjectionWindow(
  loop: IAutoMovieConstructionPortLoop,
  margin: number,
): (stationMm: number, phaseRad: number) => number {
  if (margin <= 0)
    throw new Error("breast projection window margin must be positive");
  const s0: number = loop.centre.station * 1000;
  const t0: number = loop.centre.phase;
  const as: number = loop.semi.stationMetres * 1000;
  const at: number = loop.sense * loop.semi.phaseRadians;
  const share: (c: number) => number =
    loop.shape === undefined
      ? (): number => 1
      : AutoMovieGeometryNaturalSpline.periodic(loop.shape);
  return (s: number, t: number): number => {
    const x: number = (s - s0) / as;
    const y: number = (t - t0) / at;
    const rho: number = Math.hypot(x, y) / share(Math.atan2(y, x));
    if (rho <= 1) return 1;
    if (rho >= 1 + margin) return 0;
    return 1 - smoothstep((rho - 1) / margin);
  };
}
