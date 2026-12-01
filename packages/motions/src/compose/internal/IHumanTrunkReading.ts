import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";

/*
 * Operation-owned trunk frames for several region or ray queries.
 */
export interface IHumanTrunkReading {
  /*
   * Demanded bone frames, with limb goals ignored; caller must not mutate
   * them.
   */
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;

  /*
   * A demanded region's world-metre point and unit outward normal.
   */
  region(region: AutoMovieHumanoidRegion): IHumanTrunkSurface;

  /*
   * A world ray's hit on midline colliders, throwing when it misses within
   * two statures.
   */
  surface(
    from: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): IHumanTrunkSurface;
}
