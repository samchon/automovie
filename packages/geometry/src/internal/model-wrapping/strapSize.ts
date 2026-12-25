import type { IAutoMovieModelShapeStrap } from "@automovie/interface";

import type { TellWrap } from "./TellWrap";

/** Half of what a strap is thick, and the space under it, metres. */
export function strapSize(
  shape: IAutoMovieModelShapeStrap,
  tell: TellWrap,
): { half: number; gap: number } {
  const half: number = "radius" in shape ? shape.radius : shape.thickness / 2;
  if (half <= 0 || ("width" in shape && shape.width <= 0))
    throw new RangeError("A strap needs a radius, or a width and a thickness, above 0");
  const { gap = 0 } = shape;
  if (gap < 0)
    tell("range", "gap", "A strap lies on its parts or above them. It is drawn without a gap.", gap);
  return { half, gap: Math.max(0, gap) };
}
