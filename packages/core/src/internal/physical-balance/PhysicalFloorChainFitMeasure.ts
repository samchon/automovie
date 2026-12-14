import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * A fit's residual at a posture, on a side of the floor when given.
 */
export type PhysicalFloorChainFitMeasure = (
  poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  activeFloor?: boolean,
  measuredClearance?: number,
) => number[];
