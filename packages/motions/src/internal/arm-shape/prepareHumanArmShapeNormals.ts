import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import { prepareHumanArmShapeNormal } from "./prepareHumanArmShapeNormal";

/**
 * The outward normals of some of a frame's shapes (`prepareNormal`).
 * Parameter at: The frame.
 * Parameter among: The shapes' indices.
 * Returns: Each one's reader, at the shape's index.
 */
export function prepareHumanArmShapeNormals(
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
  among: readonly number[],
): readonly (ReturnType<typeof prepareHumanArmShapeNormal> | undefined)[] {
  const out: (ReturnType<typeof prepareHumanArmShapeNormal> | undefined)[] = [];
  for (const shape of among) out[shape] = prepareHumanArmShapeNormal(at, shape);
  return out;
}
