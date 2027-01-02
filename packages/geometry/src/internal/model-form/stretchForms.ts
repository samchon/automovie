import type { IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { squareOf } from "../scalar-arithmetic/squareOf";
import type { IModelForm } from "./IModelForm";
import { PRISM_TETRAHEDRA } from "./PRISM_TETRAHEDRA";
import { convexCell } from "./convexCell";
import { flatSided } from "./flatSided";
import { prismForms } from "./prismForms";
import { stretchPrisms } from "./stretchPrisms";
import { tetrahedronTurn } from "./tetrahedronTurn";

/**
 * The convex cells between two sections of equal corners that share their faces, each face a
 * convex polygon of corners. A face whose sides stay flat on the way is one cell.
 *
 * `crossed` says that some of the stretch turns against the rest, so that it passes through
 * itself.
 */
export function stretchForms(
  before: readonly IAutoMovieVector3[],
  after: readonly IAutoMovieVector3[],
  faces: readonly (readonly number[])[],
  countOnly: boolean = false,
  moments: boolean = true,
): { readonly forms: IModelForm[]; readonly crossed: boolean } {
  const forms: IModelForm[] = [];
  let [ahead, behind]: [boolean, boolean] = [false, false];
  for (const face of faces) {
    const count: number = face.length;
    const points: IAutoMovieVector3[] = [
      ...face.map((i) => before[i]!),
      ...face.map((i) => after[i]!),
    ];
    if (countOnly) {
      const hull = buildPhysicalHullFaces(points, false);
      if (hull.faces.length === 0) continue;
      const prisms = stretchPrisms(before, after, face);
      const least: number = hull.tolerance * squareOf(2 * hull.radius);
      for (const { points: prism, turned } of prisms) {
        for (const corners of PRISM_TETRAHEDRA) {
          const turn: number = (turned ? -1 : 1) *
            tetrahedronTurn(corners.map((
            k,
          ) => prism[k]!));
          ahead ||= turn > least;
          behind ||= turn < -least;
          if (ahead && behind) return { forms, crossed: true };
        }
      }
      continue;
    }
    const whole: IModelForm | null = convexCell(points, moments);
    if (whole === null) continue;
    const prisms = stretchPrisms(before, after, face);
    if (!ahead || !behind) {
      // A corner that is off by the hull's rounding turns a cell by that over its square.
      const { radius, tolerance } = whole.cell!.hull;
      const least: number = tolerance * squareOf(2 * radius);
      for (const { points: prism, turned } of prisms) {
        if (ahead && behind) break;
        for (const corners of PRISM_TETRAHEDRA) {
          const turn: number = (turned ? -1 : 1) *
            tetrahedronTurn(corners.map((
            k,
          ) => prism[k]!));
          ahead ||= turn > least;
          behind ||= turn < -least;
          if (ahead && behind) break;
        }
      }
    }
    const sides: number[][] = face.map((_, k) => [
      k,
      (k + 1) % count,
      count + (k + 1) % count,
      count + k,
    ]);
    if (flatSided(whole, points, sides)) forms.push(whole);
    else if (count === 3)
      // A triangular face already built `whole` and tested all three side quads;
      // its stretchForms flatness decision governs at the tolerance without rebuilding the hull.
      forms.push(...prismForms(prisms[0]!.points, { cell: whole, flat: false }, moments));
    else for (const { points: prism } of prisms)
      forms.push(...prismForms(prism, undefined, moments));
  }
  return { forms, crossed: ahead && behind };
}
