import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

/**
 * A placed collider segment with its prepared data.
 *
 * The data belongs to the same neutral profile entry across pose reads.
 */
export type IHumanColliderPlacementPlaced<Prepared = undefined> =
  IAutoMovieMotionHumanColliders.IPlaced & { prepared: Prepared };
