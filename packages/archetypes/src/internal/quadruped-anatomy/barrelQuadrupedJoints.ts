import type { IAutoMovieModelPart } from "@automovie/interface";

import type { IQuadrupedBarrelBar } from "./IQuadrupedBarrelBar";
import type { IQuadrupedJointsBar } from "./IQuadrupedJointsBar";

/**
 * Admit a published barrel's root-local unit rigid frame.
 */
export function barrelQuadrupedJoints(
  part: IAutoMovieModelPart,
  posed: IQuadrupedBarrelBar,
): IQuadrupedJointsBar {
  if (
    part.attachedBone !== null ||
    posed.length <= 0 ||
    posed.frame.scale.x !== 1 ||
    posed.frame.scale.y !== 1 ||
    posed.frame.scale.z !== 1
  )
    throw new RangeError(
      `Quadruped ${part.id} requires a root-local positive axis and a unit-scale transform`,
    );
  return {
    height: posed.length,
    from: posed.from,
    to: posed.to,
    frame: posed.frame,
  };
}
