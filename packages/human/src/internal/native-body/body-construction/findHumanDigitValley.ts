import type { IHumanDigitFanSampling } from "./IHumanDigitFanSampling";

/**
 * Intersect a sampled limb ring with the plane spanned by the line through
 * the two joint midpoints and the palm or sole normal. Adjacent brackets
 * share a sample, and bisection preserves the original left-hand sign.
 */
export function findHumanDigitValley(
  stationAt: (phase: number) => number[],
  joints: [[number[], number[]], [number[], number[]]],
  up: number[],
  sampling: IHumanDigitFanSampling,
): [number, number] {
  function mid(a: number[], b: number[]): number[] {
    return [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2, (a[2]! + b[2]!) / 2];
  }
  const m1: number[] = mid(joints[0][0], joints[1][0]);
  const m2: number[] = mid(joints[0][1], joints[1][1]);
  const d: number[] = [m2[0]! - m1[0]!, m2[1]! - m1[1]!, m2[2]! - m1[2]!];
  const normal: number[] = [
    d[1]! * up[2]! - d[2]! * up[1]!,
    d[2]! * up[0]! - d[0]! * up[2]!,
    d[0]! * up[1]! - d[1]! * up[0]!,
  ];
  function side(t: number): number {
    const p: number[] = stationAt(t);
    return (
      (p[0]! - m1[0]!) * normal[0]! +
      (p[1]! - m1[1]!) * normal[1]! +
      (p[2]! - m1[2]!) * normal[2]!
    );
  }
  const count: number = sampling.valleyIntervals;
  const crossings: number[] = [];
  let prior: boolean = side(0) <= 0;
  for (let k: number = 0; k < count; ++k) {
    let lo: number = (2 * Math.PI * k) / count;
    let hi: number = (2 * Math.PI * (k + 1)) / count;
    const left: boolean = prior;
    prior = side(hi) <= 0;
    if (left === prior) continue;
    for (let i: number = 0; i < sampling.valleyBisections; ++i) {
      const middle: number = (lo + hi) / 2;
      if ((side(middle) <= 0) === left) lo = middle;
      else hi = middle;
    }
    crossings.push((lo + hi) / 2);
  }
  if (crossings.length !== 2)
    throw new Error(
      "valley: the plane crosses the limb's end " +
        crossings.length +
        " times",
    );
  return [crossings[0]!, crossings[1]!];
}
