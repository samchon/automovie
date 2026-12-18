import type {
  IAutoMovieModelRoundSection,
  IAutoMovieModelShapeLoft,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { ANGULAR } from "./ANGULAR";
import { divideModelCircle } from "./divideModelCircle";
import type { IModelArc } from "./IModelArc";
import { readModelPoint } from "./readModelPoint";

/**
 * The corners of a loft's section, in order.
 *
 * A round one follows `RegularPolygon` and `Ellipse` of build123d `fce780c8c0`
 * (`src/build123d/objects_sketch.py`).
 *
 * @throws {Error} If a radius is not positive, or a displaced corner stands at
 *   an angle where the section has none.
 */
export function sampleModelSection(
  section: IAutoMovieModelShapeLoft.Section,
): IAutoMovieVector3[] {
  if (!("segments" in section)) return section.map(readModelPoint);
  const { y, radius, at = [] } = section;
  const { x, z }: Readonly<Record<"x" | "z", number>> =
    typeof radius === "number" ? { x: radius, z: radius } : radius;
  for (const value of [
    x,
    z,
    ...at.map((corner: IAutoMovieModelRoundSection.ICorner) => corner.radius),
  ])
    if (!(value > 0 && value < Infinity))
      throw new Error(`its section's radius of ${value} is no positive length`);
  const { angles, step }: IModelArc = divideModelCircle(
    section.arc,
    section.segments,
  );
  const corners: IAutoMovieVector3[] = angles.map(
    (angle: number): IAutoMovieVector3 => ({
      x: x * Math.cos(angle),
      y,
      z: z * Math.sin(angle),
    }),
  );
  for (const corner of at) {
    const share: number = (corner.angle * DEG2RAD - angles[0]!) / step;
    const index: number = Math.round(share);
    if (
      corners[index] === undefined ||
      // The angle and the corner each carry the rounding of one angle.
      !(Math.abs(share - index) * step <= ANGULAR)
    )
      throw new Error(
        `its section has no corner at ${corner.angle} degrees to displace`,
      );
    corners[index] = {
      x: corner.radius * Math.cos(angles[index]!),
      y,
      z: corner.radius * Math.sin(angles[index]!),
    };
  }
  return corners;
}
