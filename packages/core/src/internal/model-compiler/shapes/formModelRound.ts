import type {
  IAutoMovieModelShapeRing,
  IAutoMovieModelShapeTube,
  IAutoMovieProfilePoint,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { prepareAxisAngle } from "../../rotation/quaternion/prepareAxisAngle";
import { UP } from "../../vectors/vector3/UP";
import { ZERO } from "../../vectors/vector3/ZERO";
import type { IModelSolid } from "../IModelSolid";
import { createModelCell } from "./createModelCell";
import { divideModelCircle } from "./divideModelCircle";
import type { IModelArc } from "./IModelArc";

/**
 * The convex cells of a wall turned about local Y, by section and then by
 * angle.
 *
 * Each section turns into one flat sector after another, as `extrudeRotate` of
 * OpenJSCAD `4375468d31` (`operations/extrusions/extrudeRotate.js`) and Gmsh's
 * layers of prisms (`src/mesh/meshGRegionExtruded.cpp`, `extrudeMesh`) do. The
 * sectors of one section are equal, so they share one solid, each in a frame
 * turned by its number of steps, as `replicate` of MuJoCo `da8449a12f`
 * (`src/xml/xml_native_reader.cc`) turns its copies.
 *
 * A `face` radius is the polygon's apothem, so its corners lie at the radius
 * over the cosine of half a sector (`RegularPolygon` of build123d `fce780c8c0`,
 * `src/build123d/objects_sketch.py`).
 *
 * @param sections The convex outline of each cell's section.
 * @param whole The sections that a whole circle turns into one convex solid.
 * @throws {Error} If the arc, the sectors or a radius bounds no such wall.
 */
export function formModelRound(
  shape: Pick<
    IAutoMovieModelShapeRing | IAutoMovieModelShapeTube,
    "segments" | "arc" | "radii"
  >,
  sections: readonly (readonly IAutoMovieProfilePoint[])[],
  whole: boolean,
): IModelSolid[] {
  const { angles, step, full }: IModelArc = divideModelCircle(
    shape.arc,
    shape.segments,
  );
  const stretch: number = shape.radii === "face" ? 1 / Math.cos(step / 2) : 1;
  if (whole && full)
    return sections.map(
      (section): IModelSolid =>
        createModelCell(turn(section, angles, stretch)),
    );
  // Angles run from +X toward +Z, against a right-handed turn about +Y.
  const turned: (degrees: number) => IAutoMovieQuaternion =
    prepareAxisAngle(UP);
  return sections.flatMap((section): IModelSolid[] => {
    const first: IModelSolid = createModelCell(
      turn(section, [angles[0]!, angles[0]! + step], stretch),
    );
    return Array.from(
      { length: shape.segments },
      (_: unknown, k: number): IModelSolid =>
        k === 0
          ? first
          : {
              ...first,
              local: {
                position: ZERO,
                rotation: turned(-k * step * RAD2DEG),
              },
            },
    );
  });
}

/** A section at each angle; a point on the axis stands once. */
function turn(
  section: readonly IAutoMovieProfilePoint[],
  angles: readonly number[],
  stretch: number,
): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (const { x, y } of section) {
    if (!(x >= 0)) throw new Error(`its radius of ${x} is negative`);
    if (x === 0) points.push({ x: 0, y, z: 0 });
    else
      for (const angle of angles)
        points.push({
          x: x * stretch * Math.cos(angle),
          y,
          z: x * stretch * Math.sin(angle),
        });
  }
  return points;
}
