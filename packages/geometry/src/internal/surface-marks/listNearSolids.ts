import type {
  IAutoMovieGeometryError,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieGeometrySurfaceMarks } from "../../space/AutoMovieGeometrySurfaceMarks";
import { prepareSurfaceLine } from "../surface-line/prepareSurfaceLine";
import type { INearSolid } from "./INearSolid";
import type { ISpan } from "./ISpan";
import type { IThinWidth } from "./IThinWidth";
import { edgeAcross } from "./edgeAcross";
import { prepareThinWidths } from "./prepareThinWidths";
import { spanInOwnAxes } from "./spanInOwnAxes";
import { spanSolid } from "./spanSolid";

/**
 * List every solid at every second at which its box meets that of a surface.
 *
 * @param whole Box around the surface.
 * @param reach How far from the surface along its normal a solid still counts, metres.
 * @param report Takes a solid without a face, which presses nothing.
 */
export function listNearSolids(
  presses: readonly AutoMovieGeometrySurfaceMarks.IPress[],
  whole: ISpan,
  reach: number,
  report: (error: IAutoMovieGeometryError) => void,
): readonly INearSolid[] {
  const near: INearSolid[] = [];
  for (const [number, { solid, places, offset = 0 }] of presses.entries()) {
    if (solid.kind === "terrain") continue;
    const line = prepareSurfaceLine(solid);
    if (!line.success)
      for (const error of line.errors)
        report({ ...error, path: `$input.presses[${number}].solid` });
    if (line.value === null) continue;
    const spanOf: (place: IAutoMovieRigidTransform) => ISpan = spanSolid(solid);
    const own: ISpan = spanInOwnAxes(solid, spanOf);
    const widths: readonly number[] = own.most.map(
      (value, axis) => value - own.least[axis]!,
    );
    const size: number = edgeAcross(Math.min(...widths), Math.max(...widths));
    const thinAt: (place: IAutoMovieRigidTransform) => readonly IThinWidth[] =
      prepareThinWidths(solid, own, size, reach);
    // A solid that rests keeps the box of its first row there.
    let last: Pick<INearSolid, "place" | "span" | "thin"> | undefined;
    for (const [row, place] of places.entries()) {
      if (!place) continue;
      if (last === undefined || !isSamePlace(last.place, place))
        last = { place, span: spanOf(place), thin: thinAt(place) };
      const { span, thin } = last;
      if (meets(span, whole))
        near.push({ body: line.value, place, row: offset + row, span, size, thin });
    }
  }
  return near;
}

/** Whether two places are the same number for number, so that all that is read from them is too. */
function isSamePlace(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): boolean {
  return a === b || (
    Object.is(a.position.x, b.position.x) &&
    Object.is(a.position.y, b.position.y) &&
    Object.is(a.position.z, b.position.z) &&
    Object.is(a.rotation.x, b.rotation.x) &&
    Object.is(a.rotation.y, b.rotation.y) &&
    Object.is(a.rotation.z, b.rotation.z) &&
    Object.is(a.rotation.w, b.rotation.w)
  );
}

function meets(a: ISpan, b: ISpan): boolean {
  return [0, 1, 2].every(
    (axis) => a.least[axis]! <= b.most[axis]! && b.least[axis]! <= a.most[axis]!,
  );
}
