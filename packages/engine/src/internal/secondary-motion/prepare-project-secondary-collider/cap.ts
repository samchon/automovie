import type { IAutoMovieVector3 } from "@automovie/interface";

import { add } from "../../vectors/vector3/add";
import { addScaled } from "../../vectors/vector3/addScaled";
import { dot } from "../../vectors/vector3/dot";
import { length as magnitude } from "../../vectors/vector3/length";
import { normalize } from "../../vectors/vector3/normalize";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import { perpendicular } from "./perpendicular";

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
  const direction: IAutoMovieVector3 = normalize(
    subtract(tip, base),
  );
  const along: number = dot(direction, inward);
  if (along <= rim) return tip;
  if (rim <= -1) return addScaled(base, inward, -length);
  const across: IAutoMovieVector3 = subtract(
    direction,
    scale(inward, along),
  );
  const side: IAutoMovieVector3 =
    magnitude(across) === 0
      ? perpendicular(inward)
      : normalize(across);
  return add(
    base,
    add(
      scale(inward, rim * length),
      scale(side, Math.sqrt(1 - rim * rim) * length),
    ),
  );
}
