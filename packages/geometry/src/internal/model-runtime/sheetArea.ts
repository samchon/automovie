import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { inverse, rotateVector } from "../rotation/quaternion";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Area of a sheet's outline seen along one of its part's axes.
 *
 * Every point of the outline lies under one upper and one lower face, so the
 * outline is half the sum of the faces' areas seen along the axis. Cells of an
 * extrusion or a loft meet on faces that hold the axis and add nothing.
 */
export function sheetArea(
  forms: readonly IModelForm[],
  across: "x" | "y" | "z",
): number {
  let area: number = 0;
  for (const { geometry, frame } of forms) {
    const direction: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    direction[across] = 1;
    const axis: IAutoMovieVector3 = rotateVector(
      inverse(frame.rotation),
      direction,
    );
    if (geometry.type === "mesh") {
      const { positions, indices } = geometry.mesh;
      const point = (i: number): IAutoMovieVector3 => {
        const j: number = 3 * (indices?.[i] ?? i);
        return { x: positions[j]!, y: positions[j + 1]!, z: positions[j + 2]! };
      };
      for (
        let i: number = 0;
        i < (indices?.length ??
        positions.length / 3);
        i += 3
      ) {
        const a: IAutoMovieVector3 = point(i);
        const b: IAutoMovieVector3 = point(i + 1);
        const c: IAutoMovieVector3 = point(i + 2);
        const ux: number = b.x - a.x;
        const uy: number = b.y - a.y;
        const uz: number = b.z - a.z;
        const vx: number = c.x - a.x;
        const vy: number = c.y - a.y;
        const vz: number = c.z - a.z;
        // A triangle's area is half its cross product, and the outline half the sum.
        area +=
          Math.abs(axis.x * (uy * vz - uz * vy) + axis.y * (uz * vx - ux * vz) + axis.z * (ux * vy - uy * vx)) / 4;
      }
    } else if (geometry.type === "primitive" && geometry.shape.type === "box") {
      const { width, height, depth } = geometry.shape;
      area +=
        Math.abs(axis.x) * height * depth + Math.abs(axis.y) * width * depth + Math.abs(axis.z) * width * height;
    } else if (
      geometry.type === "primitive" &&
      geometry.shape.type === "cylinder"
    ) {
      const { radius, height } = geometry.shape;
      area +=
        Math.abs(axis.y) * Math.PI * radius * radius + hypotBinary64(axis.x, axis.z) * 2 * radius * height;
    } else throw new RangeError("A mass per square metre needs a sheet, a box or a disc");
  }
  return area;
}
