import type { IAutoMovieModelShapeTorus } from "@automovie/interface";

import type { IModelContext } from "../IModelContext";
import { findModelMember } from "../findModelMember";

/**
 * The whole turns that use up what other parts leave of a rope.
 *
 * A turn spends the circle's circumference, the division of CalcTool's helical
 * coil (`https://calctool.org/electromagnetism/helical-coil`). It need not come
 * out even, so the turns are "the nearest natural number (integer greater than
 * zero)", by which `round` of CSS Backgrounds and Borders 3, section 2.9, fits
 * whole copies along a length.
 *
 * Reads the parts named by `winds.after`, once they have a form.
 *
 * @returns 1 for a torus without `winds`.
 * @throws {Error} If the rope has no length, or a part named is no strut or
 *   torus.
 */
export function windModelTorus(
  context: IModelContext,
  shape: IAutoMovieModelShapeTorus,
): number {
  const { winds, radius } = shape;
  if (winds === undefined) return 1;
  if (!(winds.length > 0 && winds.length < Infinity))
    throw new Error(`its rope of ${winds.length} is no positive length`);
  const spent: number = (winds.after ?? []).reduce(
    (sum: number, name: string): number => sum + runOf(context, name),
    0,
  );
  return Math.max(
    1,
    Math.round((winds.length - spent) / (2 * Math.PI * radius)),
  );
}

/** A part's length along its centre, metres. */
function runOf(context: IModelContext, name: string): number {
  const { member, cell, inner } = findModelMember(context, name);
  const shape = member.element?.shape;
  if (cell === null && inner === null) {
    if (shape?.type === "torus") {
      const { from, to } = shape.arc ?? { from: 0, to: 360 };
      return (
        2 *
        Math.PI *
        shape.radius *
        ((to - from) / 360) *
        windModelTorus(context, shape)
      );
    }
    if (shape?.type === "strut") return member.form!.run!;
  }
  throw new Error(
    `its rope runs through "${name}", which is no strut or torus and has no length along its centre`,
  );
}
