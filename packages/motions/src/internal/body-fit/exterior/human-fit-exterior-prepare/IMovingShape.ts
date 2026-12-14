import type { AutoMovieCorePhysics } from "@automovie/core";

import type { IMovingPair } from "./IMovingPair";
import type { MeasurePair } from "./MeasurePair";

/**
 * One moving shape, the contacts it can hold and its ordinary obstacles in the
 * scene's order.
 */
export interface IMovingShape {
  bounds: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeBounds>;
  solid: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeGjkSolid>;
  held: { groups: readonly number[]; measure: MeasurePair }[];
  ordinary: IMovingPair[];
}
