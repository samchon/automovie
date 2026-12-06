import type { AutoMovieEnginePhysics } from "@automovie/engine";
import type { MeasurePair } from "./MeasurePair";
import type { IMovingPair } from "./IMovingPair";

/**
 * One moving shape, the contacts it can hold and its ordinary obstacles in the
 * scene's order.
 */
export interface IMovingShape {
  bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>;
  solid: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid>;
  held: { groups: readonly number[]; measure: MeasurePair }[];
  ordinary: IMovingPair[];
}
