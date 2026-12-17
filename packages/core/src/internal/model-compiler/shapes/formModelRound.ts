import type {
  IAutoMovieModelShapeRing,
  IAutoMovieModelShapeTube,
  IAutoMovieProfilePoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import type { IModelSolid } from "../IModelSolid";
import { createModelCell } from "./createModelCell";

/**
 * The convex cells of a wall turned about local Y, by section and then by
 * angle.
 *
 * Each section turns into one flat sector after another, as Gmsh divides a
 * revolution into layers of prisms (`src/mesh/meshGRegionExtruded.cpp`,
 * `extrudeMesh`). A `face` radius is the polygon's apothem, so its corners lie
 * at the radius over the cosine of half a sector.
 *
 * @param sections The convex outline of each cell's section.
 * @param whole The sections that a whole circle turns into one convex solid.
 */
export function formModelRound(
  shape: Pick<
    IAutoMovieModelShapeRing | IAutoMovieModelShapeTube,
    "segments" | "arc" | "radii"
  >,
  sections: readonly (readonly IAutoMovieProfilePoint[])[],
  whole: boolean,
): IModelSolid[] {
  const { segments } = shape;
  if (!Number.isInteger(segments) || segments < 1)
    throw new Error(`its ${segments} sectors are no positive whole number`);
  const from: number = shape.arc?.from ?? 0;
  const to: number = shape.arc?.to ?? 360;
  if (!(to > from && to - from <= 360))
    throw new Error(`its arc from ${from} to ${to} degrees is no part of a circle`);
  const full: boolean = to - from === 360;
  const step: number = ((to - from) / segments) * DEG2RAD;
  const stretch: number =
    shape.radii === "face" ? 1 / Math.cos(step / 2) : 1;
  const angles: readonly [number, number][] = Array.from(
    { length: full ? segments : segments + 1 },
    (_: unknown, k: number): [number, number] => {
      const angle: number = from * DEG2RAD + k * step;
      return [Math.cos(angle), Math.sin(angle)];
    },
  );
  const solids: IModelSolid[] = [];
  for (const section of sections)
    if (whole && full)
      solids.push(createModelCell(turn(section, angles, stretch)));
    else
      for (let k: number = 0; k < segments; ++k)
        solids.push(
          createModelCell(
            turn(
              section,
              [angles[k]!, angles[(k + 1) % angles.length]!],
              stretch,
            ),
          ),
        );
  return solids;
}

/** A section at each angle; a point on the axis stands once. */
function turn(
  section: readonly IAutoMovieProfilePoint[],
  angles: readonly (readonly [number, number])[],
  stretch: number,
): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (const { x, y } of section) {
    if (!(x >= 0)) throw new Error(`its radius of ${x} is negative`);
    if (x === 0) points.push({ x: 0, y, z: 0 });
    else
      for (const [cosine, sine] of angles)
        points.push({ x: x * stretch * cosine, y, z: x * stretch * sine });
  }
  return points;
}
