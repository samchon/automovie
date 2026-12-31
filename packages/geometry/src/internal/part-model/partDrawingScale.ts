import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";

/** The factor for each axis that gives a drawing the size and the reflection of its occurrence. */
export function partDrawingScale(
  { mirror: [x, y, z] = [1, 1, 1], scale = 1 }: Pick<
    IAutoMovieGeometryPartCompiled.IOccurrence, "mirror" | "scale"
  >,
): IAutoMovieVector3 {
  return { x: x * scale, y: y * scale, z: z * scale };
}
