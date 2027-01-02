import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { squareOf } from "../scalar-arithmetic/squareOf";
import { dot, length, subtract } from "../vectors/vector3";
import type { ICoursedSections } from "./ICoursedSections";
import type { IModelForm } from "./IModelForm";
import { convexCell } from "./convexCell";
import { coursedSections } from "./coursedSections";
import { stretchForms } from "./stretchForms";

/**
 * The convex cells of an outline that runs along a course. Neighbours share whole faces, so
 * together they are one closed solid.
 *
 * Where the course turns more tightly than the outline reaches, the solid passes through
 * itself, which is told with the greatest size that does not. Where it turns back on itself,
 * both lengths end square and lie in one another, which is told too.
 */
export function coursedForms(
  shape: IAutoMovieModelShapeExtrusion,
  course: IAutoMovieModelShapeExtrusion.ICourse,
  tell: (field: string, reason: string) => void,
  moments: boolean = true,
): IModelForm[] {
  const { sections, faces, line, bind }: ICoursedSections = coursedSections(
    shape,
    course,
    undefined,
    tell,
  );
  const forms: IModelForm[] = [];
  let tight: { way: number; fits: number } | undefined;
  for (let i: number = 1; i < sections.length; ++i) {
    const before: ICoursedSections.ISection = sections[i - 1]!;
    const after: ICoursedSections.ISection = sections[i]!;
    if (after.begins) continue;
    const fits: number = fittingScale(before, after);
    if (fits <= 1 && (!tight || tight.fits > fits))
      tight = { way: before.way, fits };
    const first: number = forms.length;
    if (faces.length > 1) {
      forms.push(...stretchForms(before.points, after.points, faces, false, moments).forms);
    } else {
      const cell: IModelForm | null = convexCell([
        ...before.points,
        ...after.points,
      ], moments);
      if (cell !== null) forms.push({ ...cell, sections: [before, after] });
    }
    bind?.(before, after, !line.closed && i === 1, !line.closed && i === sections.length - 1, forms, first);
  }
  for (const { end, turnsBack } of line.pieces)
    if (turnsBack)
      tell("course", `The course turns back on itself ${end} m along it. The outline is cut off square there, and both lengths lie in one another`);
  if (tight)
    tell("course", `The outline passes through itself ${tight.way} m along its course, which turns more tightly than the outline reaches. An outline less than ${tight.fits} times as large fits`);
  if (!forms.length)
    throw new RangeError("An outline along a course needs an area and a length");
  forms[0] =
    { ...forms[0]!, track: { length: line.length, along: course.along } };
  return forms;
}

/**
 * The size, over the present one, at which the first corner stops between two sections. A
 * corner's way is that of the middle and a part that grows with the outline.
 */
function fittingScale(
  before: ICoursedSections.ISection,
  after: ICoursedSections.ISection,
): number {
  const way: IAutoMovieVector3 = subtract(after.centre, before.centre);
  const middle: number = squareOf(length(way));
  let least: number = Infinity;
  for (const [i, point] of before.points.entries()) {
    const back: number = middle - dot(subtract(after.points[i]!, point), way);
    if (back > 0) least = Math.min(least, middle / back);
  }
  return least;
}
