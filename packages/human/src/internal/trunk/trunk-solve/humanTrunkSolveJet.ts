import type { IAutoMovieHumanTrunkSolve } from "@automovie/interface";

/**
 * A function with its first two derivatives by central differences over
 * 0.05 mm: the displacements are smooth closed forms, so the differences
 * carry the derivatives the sector joins need.
 *
 * @param f The function of z.
 * @returns The function returning `[f, f', f'']`.
 */
export function humanTrunkSolveJet(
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
