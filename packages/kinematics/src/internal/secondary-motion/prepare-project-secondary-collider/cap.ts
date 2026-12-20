import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { perpendicular } from "./perpendicular";

const add = AutoMovieGeometryVector3.add;
const addScaled = AutoMovieGeometryVector3.addScaled;
const dot = AutoMovieGeometryVector3.dot;
const magnitude = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * The tip moved onto the rim of the cap `direction · inward > rim` of the
 * length sphere, when it lies inside the cap.
 */
export function cap(
  base: IAutoMovieVector3,
  length: number,
  tip: IAutoMovieVector3,
  inward: IAutoMovieVector3,
  rim: number,
): IAutoMovieVector3 {
  const direction: IAutoMovieVector3 = normalize(subtract(tip, base));
  const along: number = dot(direction, inward);
  if (along <= rim) return tip;
  if (rim <= -1) return addScaled(base, inward, -length);
  const across: IAutoMovieVector3 = subtract(direction, scale(inward, along));
  const side: IAutoMovieVector3 =
    magnitude(across) === 0 ? perpendicular(inward) : normalize(across);
  return add(
    base,
    add(
      scale(inward, rim * length),
      scale(side, Math.sqrt(1 - rim * rim) * length),
    ),
  );
}
