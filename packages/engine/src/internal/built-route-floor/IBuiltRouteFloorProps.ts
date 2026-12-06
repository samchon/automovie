import type {
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What one floor is prepared from.
 */
export interface IBuiltRouteFloorProps {
  space: string;
  surface: IAutoMovieSurface;

  /**
   * Footprints of raised connector runs over the surface. Like the
   * surface's holes their rims stay on the floor, because a connector's own
   * stop lies on the rim at its foot.
   */
  flights: readonly (readonly IAutoMovieVector3[])[];

  /**
   * Staged obstacle footprints in the surface's space; their rims are off
   * the floor.
   */
  obstacles: readonly (readonly IAutoMovieVector3[])[];
  radius: number;
  ground: (x: number, z: number) => number;

  /**
   * Is there room for the mover's height above the plan point?
   */
  headroom: (point: IAutoMovieVector3) => boolean;
}
