import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGeometryError,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreGarmentFabric as Fabric } from "../../garment/AutoMovieCoreGarmentFabric";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { addScaled, cross, dot, length, scale, subtract } from "../vectors/vector3";
import type { IFabricBend } from "./IFabricBend";
import type { IFabricCurvature } from "./IFabricCurvature";
import type { IFabricElement } from "./IFabricElement";
import { yarnStress } from "./yarnStress";

/**
 * St Venant-Kirchhoff energy with independent warp, weft and shear moduli.
 * Differentiate through C = FᵀF, as in Mueller et al., Strain Based
 * Dynamics (2014), to recover the external force holding each vertex.
 */
export function measureFabric(
  fabric: IAutoMovieGarmentFabric,
  count: number,
  elements: readonly IFabricElement[],
  bends: readonly IFabricBend[],
  curvature: readonly IFabricCurvature[][],
  boundary: readonly boolean[],
  positions: readonly IAutoMovieVector3[],
  normals: readonly IAutoMovieVector3[],
): Fabric.Result<Fabric.IMeasurement> {
  if (positions.length !== count || normals.length !== elements.length)
    return refuseGeometry("measurement", "Missing positions or reference normals");
  const errors: IAutoMovieGeometryError[] = [];
  const metrics: Fabric.IMetric[] = [];
  const reactions: IAutoMovieVector3[] = [];
  const xyz: Float64Array = new Float64Array(count * 3);
  for (const [i, p] of positions.entries()) {
    xyz[3 * i] = p.x;
    xyz[3 * i + 1] = p.y;
    xyz[3 * i + 2] = p.z;
    reactions.push({ x: 0, y: 0, z: 0 });
  }
  let membrane: number = 0;
  let bending: number = 0;
  for (const [i, { vertices, area, warp, weft }] of elements.entries()) {
    const [a, b, c] = vertices;
    const x: IAutoMovieVector3 = subtract(positions[b]!, positions[a]!);
    const y: IAutoMovieVector3 = subtract(positions[c]!, positions[a]!);
    const u: IAutoMovieVector3 = addScaled(scale(x, warp[0]), y, warp[1]);
    const v: IAutoMovieVector3 = addScaled(scale(x, weft[0]), y, weft[1]);
    const normal: IAutoMovieVector3 = cross(u, v);
    const oriented: number = dot(normal, normals[i]!);
    const areaRatio: number = length(normal);
    if (!(oriented > 0 && Number.isFinite(oriented) && areaRatio > 0 && Number.isFinite(areaRatio))) {
      errors.push(...refuseGeometry("measurement", "Collapsed or inverted fabric element", {
        path: `faces[${i}]`, value: oriented,
      }).errors);
      continue;
    }
    const uu: number = dot(u, u);
    const vv: number = dot(v, v);
    const shear: number = dot(u, v);
    metrics.push({ warp: Math.sqrt(uu), weft: Math.sqrt(vv),
      shear: Math.atan2(shear, areaRatio), areaRatio });
    const e: number = (uu - 1) / 2;
    const f: number = (vv - 1) / 2;
    const s: number = yarnStress(fabric.warp, uu);
    const t: number = yarnStress(fabric.weft, vv);
    const g: number = fabric.shear * shear;
    membrane += area * (e * s + f * t + shear * g) / 2;
    const du: IAutoMovieVector3 = addScaled(scale(u, s), v, g);
    const dv: IAutoMovieVector3 = addScaled(scale(v, t), u, g);
    for (const k of [0, 1] as const) {
      const j: number = vertices[k + 1]!;
      const force: IAutoMovieVector3 = addScaled(scale(du, warp[k]), dv, weft[k]);
      reactions[j] = addScaled(reactions[j]!, force, area);
      reactions[a] = addScaled(reactions[a]!, force, -area);
    }
  }
  if (errors.length) return { success: false, errors, value: null };
  // Zero Poisson coupling, as for the membrane. Integrate the squared
  // Frobenius norm, then differentiate the same quadratic form. Each
  // hinge receives the contributions of both incident triangles.
  const angles: Float64Array = Float64Array.from(bends, (bend) => bend.angle(xyz));
  const moments: Float64Array = new Float64Array(bends.length);
  let boundaryBending: number = 0;
  for (const [i, weights] of curvature.entries()) {
    const stiffness: number = fabric.bending * elements[i]!.area;
    let a: number = 0;
    let b: number = 0;
    let c: number = 0;
    for (const { bend, xx, xy, yy } of weights) {
      a += xx * angles[bend]!;
      b += xy * angles[bend]!;
      c += yy * angles[bend]!;
    }
    const energy: number = stiffness * (a * a + 2 * b * b + c * c) / 2;
    bending += energy;
    if (boundary[i]) boundaryBending += energy;
    for (const { bend, xx, xy, yy } of weights)
      moments[bend]! += stiffness * (xx * a + 2 * xy * b + yy * c);
  }
  const scratch: Float64Array = new Float64Array(12);
  for (const [j, bend] of bends.entries()) {
    const angle: number = angles[j]!;
    const gradient: ArrayLike<number> | null = bend.gradient(xyz, scratch);
    if (!gradient || !(Math.abs(angle) < Math.PI)) {
      errors.push(...refuseGeometry("measurement", "Unresolved fabric hinge", { value: bend.vertices }).errors);
      continue;
    }
    const moment: number = moments[j]!;
    for (const [i, vertex] of bend.vertices.entries()) {
      const force: IAutoMovieVector3 = reactions[vertex]!;
      force.x += moment * gradient[3 * i]!;
      force.y += moment * gradient[3 * i + 1]!;
      force.z += moment * gradient[3 * i + 2]!;
    }
  }
  if (errors.length) return { success: false, errors, value: null };
  if (!Number.isFinite(membrane + bending) ||
      reactions.some((r: IAutoMovieVector3): boolean => ![r.x, r.y, r.z].every(Number.isFinite)))
    return refuseGeometry("measurement", "Unrepresentable fabric energy or reaction");
  return { success: true, value: { metrics, membrane, bending, boundaryBending, reactions } };
}
