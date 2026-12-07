import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IObstacle } from "./IObstacle";

/**
 * A designated collider, the moving bone that holds it and the groups whose
 * minima it can supply.
 */
export interface IHeldMember {
  bone: AutoMovieHumanoidBone;
  groups: number[];
  obstacle: IObstacle;
}
