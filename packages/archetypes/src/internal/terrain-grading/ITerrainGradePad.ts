import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/**
 * A resolved area with a level apron and a smooth transition to its
 * surroundings.
 */
export interface ITerrainGradePad {
  /**
   * Scoped diagnostic name.
   */
  id: string;

  /**
   * World XZ stored under the shared planar X/Y names.
   */
  outline: IAutoMoviePlanarPoint[];

  /**
   * Level world Y and shoulder width in metres.
   */
  height: number;
  shoulder: number;

  /**
   * A separately built floor owns support inside this plateau.
   */
  cut: boolean;
}
