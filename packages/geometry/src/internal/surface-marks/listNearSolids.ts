import type {
  IAutoMovieGeometryError,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieGeometrySurfaceMarks } from "../../space/AutoMovieGeometrySurfaceMarks";
import { inverse } from "../rotation/quaternion/inverse";
import { prepareSurfaceLine } from "../surface-line/prepareSurfaceLine";
import { EDGES_ACROSS } from "./EDGES_ACROSS";
import type { INearSolid } from "./INearSolid";
import type { ISpan } from "./ISpan";
import { spanSolid } from "./spanSolid";

/**
 * List every solid at every second at which its box meets that of a surface.
 *
 * @param whole Box around the surface.
 * @param report Takes a solid without a face, which presses nothing.
 */
export function listNearSolids(
  presses: readonly AutoMovieGeometrySurfaceMarks.IPress[],
  whole: ISpan,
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
    const own: ISpan = spanOf({
      position: { x: 0, y: 0, z: 0 },
      rotation: inverse(solid.transform.rotation),
    });
    const widths: readonly number[] = own.most.map(
      (value, axis) => value - own.least[axis]!,
    );
    const size: number = Math.max(Math.min(...widths), FLAT * Math.max(...widths)) /
      EDGES_ACROSS;
    for (const [row, place] of places.entries()) {
      if (!place) continue;
      const span: ISpan = spanOf(place);
      if (meets(span, whole))
        near.push({ body: line.value, place, row: offset + row, span, size });
    }
  }
  return near;
}

/** Share of the greatest width of a solid below which its least one is not looked at, such as that of a sole. */
const FLAT: number = 0.1;

function meets(a: ISpan, b: ISpan): boolean {
  return [0, 1, 2].every(
    (axis) => a.least[axis]! <= b.most[axis]! && b.least[axis]! <= a.most[axis]!,
  );
}
