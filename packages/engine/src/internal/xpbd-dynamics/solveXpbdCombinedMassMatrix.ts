import type { IAutoMovieVector3 } from "@automovie/interface";


/** Solve the summed point or angular inverse-mass system, or return null if singular. */
export function solveXpbdCombinedMassMatrix(
  left: number[],
  right: number[],
  target: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  return solve(add(left, right), target);
}

function add(a: number[], b: number[]): number[] {
  return a.map((value: number, index: number): number => value + b[index]!);
}

function solve(k: number[], b: IAutoMovieVector3): IAutoMovieVector3 | null {
  const a: number = k[0]!;
  const bb: number = k[1]!;
  const c: number = k[2]!;
  const d: number = k[3]!;
  const e: number = k[4]!;
  const f: number = k[5]!;
  const g: number = k[6]!;
  const h: number = k[7]!;
  const i: number = k[8]!;
  const det: number =
    a * (e * i - f * h) - bb * (d * i - f * g) + c * (d * h - e * g);
  if (det === 0) return null;
  return {
    x:
      (b.x * (e * i - f * h) -
        bb * (b.y * i - f * b.z) +
        c * (b.y * h - e * b.z)) /
      det,
    y:
      (a * (b.y * i - f * b.z) -
        b.x * (d * i - f * g) +
        c * (d * b.z - b.y * g)) /
      det,
    z:
      (a * (e * b.z - b.y * h) -
        bb * (d * b.z - b.y * g) +
        b.x * (d * h - e * g)) /
      det,
  };
}
