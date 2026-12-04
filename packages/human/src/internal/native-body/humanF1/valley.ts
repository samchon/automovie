import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type { IAutoMovieHumanConicLoft, IAutoMovieViewLoft } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";

export function valley(
  family: IAutoMovieHumanConicLoft.IFamily,
  station: number,
  joints: [[number[], number[]], [number[], number[]]],
  up: number[],
): [number, number] {
  const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
    family,
    family.knots,
  );
  if (loft.chain === null) throw new Error("valley: the limb does not loft");
  const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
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
  const stationAt: (t: number) => number[] = AutoMovieEngineLoftPoint.sampler(
    chain,
    station,
  );
  function side(t: number): number {
    const p: number[] = stationAt(t);
    return (
      (p[0]! - m1[0]!) * normal[0]! +
      (p[1]! - m1[1]!) * normal[1]! +
      (p[2]! - m1[2]!) * normal[2]!
    );
  }
  const count: number = 720;
  const crossings: number[] = [];
  for (let k: number = 0; k < count; ++k) {
    let [lo, hi]: number[] = [
      (2 * Math.PI * k) / count,
      (2 * Math.PI * (k + 1)) / count,
    ];
    if (side(lo!) <= 0 === side(hi!) <= 0) continue;
    for (let i: number = 0; i < 50; ++i) {
      const middle: number = (lo! + hi!) / 2;
      if (side(middle) <= 0 === side(lo!) <= 0) lo = middle;
      else hi = middle;
    }
    crossings.push((lo! + hi!) / 2);
  }
  if (crossings.length !== 2)
    throw new Error(
      "valley: the plane crosses the limb's end " +
        crossings.length +
        " times",
    );
  return [crossings[0]!, crossings[1]!];
}
