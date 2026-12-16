import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { solve3 } from "../vectors/tuple3/solve3";
import type { IFabricCurvature } from "./IFabricCurvature";
import type { IFabricSide } from "./IFabricSide";

/**
 * Liang, Corotational Hinge-based Thin Plates/Shells (2025), §4.5,
 * equations 46–52 and 60–61. https://arxiv.org/abs/2502.10872
 *
 * Express the slope jump across each edge on the three quadratic basis
 * functions. Subtract the linear height along the chord before dividing
 * by each opposite point's altitude. For opposite coordinates (s,h)
 * and (t,-k) this leaves s(s-l)/(2h) + t(t-l)/(2k), s-t, (h+k)/2
 * as coefficients of tangent, mixed and normal curvature. The free ghost
 * is the reflection through the edge midpoint with zero slope jump.
 * Invert once in the flat chart. Use signed dihedral angles for the
 * jumps so a rigid rotation carries no energy or moment.
 */
export function prepareFabricCurvature(
  sides: readonly IFabricSide[],
  face: number,
  averagedFaces: number[],
): IFabricCurvature[] {
  const rows: AutoMovieVector3Tuple[] = [];
  for (const { x, y, length, along, height: h, neighbor } of sides) {
    const l: number = neighbor ? (length + neighbor.length) / 2 : length;
    const k: number = neighbor?.height ?? h;
    const s: number = along * (l / length);
    const t: number = l - (neighbor ? neighbor.along * (l / neighbor.length) : s);
    const a: number = s * (s - l) / (2 * h) + t * (t - l) / (2 * k);
    const b: number = s - t;
    const c: number = (h + k) / 2;
    rows.push([
      a * x * x - b * x * y + c * y * y,
      2 * (a - c) * x * y + b * (x * x - y * y),
      a * y * y + b * x * y + c * x * x,
    ]);
  }
  const column = (i: number): AutoMovieVector3Tuple => [rows[0]![i]!, rows[1]![i]!, rows[2]![i]!];
  const xx = column(0);
  const xy = column(1);
  const yy = column(2);
  const weights: IFabricCurvature[] = [];
  for (const [i, side] of sides.entries()) {
    if (side.bend === undefined) continue;
    const unit: AutoMovieVector3Tuple = [0, 0, 0];
    unit[i] = 1;
    const w: AutoMovieVector3Tuple | null = solve3(xx, xy, yy, unit);
    if (!w) {
      // Six points on one conic do not determine a quadratic. Preserve
      // the observed folds with Grinspun et al., Computing discrete shape
      // operators on general meshes (2006), eq. 4. Each m mᵀ term uses
      // the unit conormal m and the weight edge length / (2 area).
      averagedFaces.push(face);
      weights.length = 0;
      for (const { bend, x, y, height } of sides)
        if (bend !== undefined)
          weights.push({ bend, xx: y * y / height, xy: -x * y / height, yy: x * x / height });
      break;
    }
    weights.push({ bend: side.bend, xx: w[0], xy: w[1], yy: w[2] });
  }
  return weights;
}
