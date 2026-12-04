import type { IAutoMovieHumanTrunkSolve } from "@automovie/interface";

export function jet(
  f: IAutoMovieHumanTrunkSolve.JetF,
): IAutoMovieHumanTrunkSolve.JetResult {
  const h: number = 0.05;

  return (z: number): [number, number, number] => {
    const a: number = f(z - h);
    const m: number = f(z);
    const c: number = f(z + h);

    return [m, (c - a) / (2 * h), (a - 2 * m + c) / (h * h)];
  };
}
