import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanFitExteriorPair } from "../IHumanFitExteriorPair";

/**
 * One pair's witness at the moving segment's pose.
 */
export type MeasurePair = (
  pose: IAutoMovieRigidTransform,
) => IHumanFitExteriorPair;
