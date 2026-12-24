import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { triangulateRegion } from "../planar-region/triangulateRegion";
import { add, cross, dot, length, normalize, subtract } from "../vectors/vector3";
import { FormFailure } from "./FormFailure";
import type { IModelForm } from "./IModelForm";
import { convexRing } from "./convexRing";
import { stretchForms } from "./stretchForms";

/**
 * The convex cells of a loft with holes or with a recess in one of its sections, or `null`
 * where every section is convex and the hull of two neighbours holds no more than the loft.
 *
 * All sections share one set of triangles. The triangles of a section are taken that turn one
 * way through every stretch. Where those of none do, the stretches that pass through
 * themselves are told.
 */
export function openLoftForms(
  outer: readonly (readonly IAutoMovieVector3[])[],
  holes: readonly (readonly (readonly IAutoMovieVector3[])[])[],
  tell: (field: string, reason: string) => void,
): IModelForm[] | null {
  const flat: readonly (((point: IAutoMovieVector3) => IAutoMovieVector2) | null)[] = outer.map(sectionPlane);
  if (!holes.length && outer.every((row, i) => !flat[i] || convexRing(row.map(flat[i]!), roundingOf(row))))
    return null;
  const sections: readonly (readonly IAutoMovieVector3[])[] = outer.map((row, i) =>
    [...row, ...holes.flatMap((rows) => rows[i]!)]);
  let best: { readonly forms: readonly IModelForm[]; readonly crossed: readonly number[] } | undefined;
  let failure: FormFailure | undefined;
  for (const [i, plane] of flat.entries()) {
    if (!plane) continue;
    const region = triangulateRegion(
      outer[i]!.map(plane),
      holes.map((rows) => rows[i]!.map(plane)),
      `section ${i} of the loft`,
    );
    if (!region.success) {
      failure ??= new FormFailure("model.loft", region.errors);
      continue;
    }
    const { triangles, sourceIndices } = region.value;
    const faces: number[][] = Array.from({ length: triangles.length / 3 }, (_, k) =>
      triangles.slice(3 * k, 3 * k + 3).map((corner) => sourceIndices[corner]!));
    const crossed: number[] = [];
    const forms: IModelForm[] = [];
    for (let k: number = 1; k < sections.length; ++k) {
      const stretch = stretchForms(sections[k - 1]!, sections[k]!, faces);
      if (stretch.crossed) crossed.push(k);
      forms.push(...stretch.forms);
    }
    if (!best || crossed.length < best.crossed.length) best = { forms, crossed };
    if (!crossed.length) break;
  }
  if (!best) throw failure ?? new RangeError("Every section of the loft is flat");
  for (const row of best.crossed)
    tell("outer", `The loft passes through itself between sections ${row - 1} and ${row}`);
  if (!best.forms.length) throw new RangeError("The loft has no volume");
  return [...best.forms];
}

/**
 * How far a corner may be off in the plane of its section. The normal, the axes and the two
 * products take some thirty roundings of the greatest coordinate.
 */
function roundingOf(row: readonly IAutoMovieVector3[]): number {
  return 32 * Number.EPSILON * Math.max(...row.flatMap(({ x, y, z }) => [Math.abs(x), Math.abs(y), Math.abs(z)]));
}

/** Read points in the plane of a section, or `null` where it encloses no area. */
function sectionPlane(
  row: readonly IAutoMovieVector3[],
): ((point: IAutoMovieVector3) => IAutoMovieVector2) | null {
  const origin: IAutoMovieVector3 = row[0]!;
  let area: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let wide: IAutoMovieVector3 = area;
  for (const [i, point] of row.entries()) {
    const arm: IAutoMovieVector3 = subtract(point, origin);
    area = add(area, cross(arm, subtract(row[(i + 1) % row.length]!, origin)));
    if (length(arm) > length(wide)) wide = arm;
  }
  const normal: IAutoMovieVector3 = normalize(area);
  if (length(normal) <= 0) return null;
  const x: IAutoMovieVector3 = normalize(wide);
  const y: IAutoMovieVector3 = cross(normal, x);
  return (point) => {
    const arm: IAutoMovieVector3 = subtract(point, origin);
    return { x: dot(arm, x), y: dot(arm, y) };
  };
}
