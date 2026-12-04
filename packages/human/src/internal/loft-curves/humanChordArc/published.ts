import type { IAutoMovieArcLengthJet, IAutoMovieHumanChordArc } from "@automovie/interface";

import { jet } from "./jet";

export function published(
  a: IAutoMovieHumanChordArc.IEnd,
  b: IAutoMovieHumanChordArc.IEnd,
  fullness: number,
  xi: number,
): IAutoMovieArcLengthJet {
  const [p, d1, d2] = jet(a, b, fullness, xi);
  const speed: number = Math.hypot(d1[0]!, d1[1]!) || 1;
  const tangent: number[] = d1.map((v: number): number => v / speed);
  const along: number = (d2[0]! * tangent[0]! + d2[1]! * tangent[1]!) / speed;
  return {
    point: p,
    tangent,
    curvature: d2.map(
      (v: number, k: number): number =>
        (v - along * speed * tangent[k]!) / (speed * speed),
    ),
  };
}
