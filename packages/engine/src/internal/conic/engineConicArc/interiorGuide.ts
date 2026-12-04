import type { IAutoMoviePolarSector } from "@automovie/interface";

/*
 * Read the existing polar quotient arithmetic from an already evaluated
 * normalized interior point.
 */
export function interiorGuide(
  A: number,
  B: number,
  w: number,
  t: number,
  start: number,
  scale: number,
  C: readonly [number, number],
): IAutoMoviePolarSector.IGuide {
  const s: number = 1 - t;
  const D: number = s * s + 2 * w * t * s + t * t;
  const D1: number = -2 * s + 2 * w * (1 - 2 * t) + 2 * t;
  const D2: number = 4 - 4 * w;
  const N1: [number, number] = [
    -2 * s * A + 2 * w * (1 - 2 * t) * A,
    2 * w * (1 - 2 * t) * B + 2 * t * B,
  ];
  const N2: [number, number] = [2 * A - 4 * w * A, 2 * B - 4 * w * B];
  const C1: [number, number] = [
    (N1[0] - C[0] * D1) / D,
    (N1[1] - C[1] * D1) / D,
  ];
  const C2: [number, number] = [
    (N2[0] - 2 * C1[0] * D1 - C[0] * D2) / D,
    (N2[1] - 2 * C1[1] * D1 - C[1] * D2) / D,
  ];
  const rho: number = Math.hypot(...C);
  const rt: number = (C[0] * C1[0] + C[1] * C1[1]) / rho;
  const pt: number = (C[0] * C1[1] - C[1] * C1[0]) / (rho * rho);
  const rtt: number =
    (C1[0] * C1[0] + C1[1] * C1[1] + C[0] * C2[0] + C[1] * C2[1] - rt * rt) /
    rho;
  const ptt: number =
    (C[0] * C2[1] - C[1] * C2[0]) / (rho * rho) - (2 * pt * rt) / rho;
  return {
    angle: start + Math.atan2(C[1], C[0]),
    value: rho * scale,
    slope: (rt / pt) * scale,
    curvature: ((rtt * pt - rt * ptt) / (pt * pt * pt)) * scale,
  };
}
