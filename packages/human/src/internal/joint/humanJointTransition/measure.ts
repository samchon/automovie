import type { AutoMovieVector3Tuple, IAutoMovieHumanJointTransition } from "@automovie/interface";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";
import { AutoMovieHumanSkinStep } from "../../../skeleton/AutoMovieHumanSkinStep";

import { STRETCH } from "./STRETCH";
import { SECTORS } from "./SECTORS";
import { evaluate } from "./evaluate";
import { dot } from "./dot";

export function measure(
  input: IAutoMovieHumanJointTransition.IMeasure,
): IAutoMovieHumanJointTransition.ISectors {
  const n: AutoMovieVector3Tuple = input.normal;
  const a: AutoMovieVector3Tuple = Math.abs(n[0]) < 0.9 ? FORWARD : LEFT;
  const u: AutoMovieVector3Tuple = AutoMovieHumanSkeletonMath.unit(
    AutoMovieHumanSkeletonMath.sub(
      a,
      AutoMovieHumanSkeletonMath.times(n, dot(a, n)),
    ),
  );
  const v: AutoMovieVector3Tuple = cross(n, u);
  const most: number = Math.max(input.least, input.most);
  // Half width per metre of rho that holds the stretch bound (derived): the
  // step's peak slope SLOPE/h times the blend's angular slope 4 tan(theta/4)
  // times rho stays at STRETCH - 1. Rho is read square to the normal, in the
  // registered frame, metres; the result feeds the plane's step through `half`.
  const gain: number =
    (4 * Math.tan(input.turn / 4) * AutoMovieHumanSkinStep.SLOPE) /
    (STRETCH - 1);
  const points: Float64Array = input.points;
  let widest: number = input.least;
  let bins: number[] = [];
  for (let pass: number = 0; pass < 2; pass++) {
    const rho: number[] = new Array<number>(SECTORS).fill(0);
    for (let i: number = 0; i < points.length / 3; i++) {
      if (!input.held(i)) continue;
      const r: AutoMovieVector3Tuple = [
        points[3 * i]! - input.at[0],
        points[3 * i + 1]! - input.at[1],
        points[3 * i + 2]! - input.at[2],
      ];
      if (Math.abs(dot(r, n)) > AutoMovieHumanSkinStep.LEVEL * widest)
        continue;
      const x: number = dot(r, u);
      const y: number = dot(r, v);
      const k: number =
        Math.floor(
          ((Math.atan2(y, x) + 2 * Math.PI) / (2 * Math.PI)) * SECTORS,
        ) % SECTORS;
      rho[k] = Math.max(rho[k]!, Math.hypot(x, y));
    }
    // A sector with no skin of its own takes the widest's.
    const fill: number = Math.max(...rho);
    bins = rho.map((r: number): number =>
      Math.min(most, Math.max(input.least, gain * (r > 0 ? r : fill))),
    );
    widest = Math.max(...bins);
  }
  const terms: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  bins.forEach((h: number, k: number): void => {
    const phi: number = ((k + 0.5) / SECTORS) * 2 * Math.PI;
    terms[0] += h / SECTORS;
    terms[1] += (2 * h * Math.cos(phi)) / SECTORS;
    terms[2] += (2 * h * Math.sin(phi)) / SECTORS;
    terms[3] += (2 * h * Math.cos(2 * phi)) / SECTORS;
    terms[4] += (2 * h * Math.sin(2 * phi)) / SECTORS;
  });

  // Two harmonics round a sector's peak off, so the profile rises by its
  // largest shortfall and covers every sector's need.
  let short: number = 0;
  bins.forEach((h: number, k: number): void => {
    const phi: number = ((k + 0.5) / SECTORS) * 2 * Math.PI;
    short = Math.max(short, h - evaluate(terms, phi));
  });
  terms[0] += short;
  return { u, v, terms, least: input.least, most: Math.min(most, widest) };
}

function cross(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/*
 * Forward in the registered frame.
 */
const FORWARD: AutoMovieVector3Tuple = [1, 0, 0];

/*
 * The figure's left in the registered frame.
 */
const LEFT: AutoMovieVector3Tuple = [0, 0, 1];
