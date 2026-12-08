import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import { humanArmShapeBoxExtrema as extrema } from "../../internal/arm-shape/humanArmShapeBoxExtrema";

/**
 * Take a fixed obstacle's axis extrema once when its frame is prepared.
 * Parameter shape: The obstacle's borrowed shape.
 * Returns: The hull's local least x, y, z and greatest x, y, z, in metres.
 */
export function prepareHumanArmShapeBox(
  shape: IAutoMovieMotionHumanArmGeometry.IShape["shape"],
): IAutoMovieMotionHumanArmGeometry.IShape["hullBox"] {
  return shape.kind === "hull" ? extrema(shape.points) : undefined;
}
