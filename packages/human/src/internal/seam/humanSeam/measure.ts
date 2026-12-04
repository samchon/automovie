import type { IAutoMovieHumanSeam, IAutoMovieHumanSeamConstruction } from "@automovie/interface";

import { angle } from "./angle";
import { dot } from "./dot";
import { sub } from "./sub";
import { scale } from "./scale";
import { norm } from "./norm";

export function measure(
  owner: IAutoMovieHumanSeam.ISurfaceJet,
  neighbour: IAutoMovieHumanSeam.ISurfaceJet,
): IAutoMovieHumanSeamConstruction.IMeasure {
  const n0: number[] = normalOf(owner);
  const n1: number[] = normalOf(neighbour);
  return {
    gap: norm(sub(neighbour.point, owner.point)),
    angle: angle(n0, n1),
    curvature: Math.abs(across(neighbour, n1) - across(owner, n0)),
  };
}

/*
 * Unit normal `along x across` of a surface jet, 3D.
 */
function normalOf(jet: IAutoMovieHumanSeam.ISurfaceJet): number[] {
  const a: readonly number[] = jet.along;
  const c: readonly number[] = jet.across;
  const n: number[] = [
    a[1]! * c[2]! - a[2]! * c[1]!,
    a[2]! * c[0]! - a[0]! * c[2]!,
    a[0]! * c[1]! - a[1]! * c[0]!,
  ];
  return scale(n, 1 / (norm(n) || 1));
}

/*
 * Normal curvature of a surface jet in the unit tangent direction across its
 * seam, `w = (across - (across . T) T) / |...|`, read against normal n.
 */
function across(
  jet: IAutoMovieHumanSeam.ISurfaceJet,
  n: readonly number[],
): number {
  const speed: number = norm(jet.along) || 1;
  const T: number[] = scale(jet.along, 1 / speed);
  const lean: number = dot(jet.across, T);
  const q: number[] = jet.across.map(
    (v: number, k: number): number => v - lean * T[k]!,
  );
  const b: number = 1 / (norm(q) || 1);
  const a: number = (-lean * b) / speed;
  return (
    a * a * dot(jet.alongSecond, n) +
    2 * a * b * dot(jet.twist, n) +
    b * b * dot(jet.acrossSecond, n)
  );
}
