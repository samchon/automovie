import type { IAutoMovieEnginePerformShotGateContext } from "@automovie/interface";

/**
 * The staged lookups and collector one positional target reads.
 */
export type ITargetContext = Pick<
  IAutoMovieEnginePerformShotGateContext,
  | "out"
  | "nodeIds"
  | "nodePositions"
  | "formationPoints"
  | "formationById"
  | "skeleton"
  | "hasActorContext"
  | "targetAt"
>;
