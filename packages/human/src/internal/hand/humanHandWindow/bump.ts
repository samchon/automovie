import type { IAutoMovieHumanHandWindow } from "@automovie/interface";

export function bump(x: number): IAutoMovieHumanHandWindow.IJet {
  if (Math.abs(x) >= 1) return { value: 0, slope: 0, curvature: 0 };
  const q: number = 1 - x * x;
  return {
    value: q ** 3,
    slope: -6 * x * q * q,
    curvature: q * (30 * x * x - 6),
  };
}
