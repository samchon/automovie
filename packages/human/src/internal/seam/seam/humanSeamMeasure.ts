import type {
  IAutoMovieHumanSeam,
  IAutoMovieHumanSeamConstruction,
} from "@automovie/interface";

import { humanSeamAngle } from "./humanSeamAngle";
import { humanSeamDot } from "./humanSeamDot";
import { humanSeamNorm } from "./humanSeamNorm";
import { humanSeamScale } from "./humanSeamScale";
import { humanSeamSub } from "./humanSeamSub";

/**
 * Readings between an owner's and a neighbour's surface at one seam point
 * (J8): gap, angle between the normals `along x across`, and the jump of
 * normal curvature in the plane normal to the seam's tangent.
 *
 * The normal curvature in the unit direction `w` across the seam in the
 * tangent plane is the second fundamental form there,
 * `a^2 L + 2 a b M + b^2 N` with `w = a P_along + b P_across` and
 * `L, M, N` the second derivatives' normal components; it depends on the
 * surface alone, not on how either piece parameterises it. Both jets must
 * run `along` the same way and `across` away from the owner, so normals
 * that agree mean a shared tangent plane and opposite ones a fold. 3D only.
 */
export function humanSeamMeasure(
  owner: IAutoMovieHumanSeam.ISurfaceJet,
  neighbour: IAutoMovieHumanSeam.ISurfaceJet,
): IAutoMovieHumanSeamConstruction.IMeasure {
  const n0: number[] = normalOf(owner);
  const n1: number[] = normalOf(neighbour);
  return {
    gap: humanSeamNorm(humanSeamSub(neighbour.point, owner.point)),
    angle: humanSeamAngle(n0, n1),
    curvature: Math.abs(across(neighbour, n1) - across(owner, n0)),
  };
}

/**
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
  return humanSeamScale(n, 1 / (humanSeamNorm(n) || 1));
}

/**
 * Normal curvature of a surface jet in the unit tangent direction across its
 * seam, `w = (across - (across . T) T) / |...|`, read against normal n.
 */
function across(
  jet: IAutoMovieHumanSeam.ISurfaceJet,
  n: readonly number[],
): number {
  const speed: number = humanSeamNorm(jet.along) || 1;
  const T: number[] = humanSeamScale(jet.along, 1 / speed);
  const lean: number = humanSeamDot(jet.across, T);
  const q: number[] = jet.across.map(
    (v: number, k: number): number => v - lean * T[k]!,
  );
  const b: number = 1 / (humanSeamNorm(q) || 1);
  const a: number = (-lean * b) / speed;
  return (
    a * a * humanSeamDot(jet.alongSecond, n) +
    2 * a * b * humanSeamDot(jet.twist, n) +
    b * b * humanSeamDot(jet.acrossSecond, n)
  );
}
