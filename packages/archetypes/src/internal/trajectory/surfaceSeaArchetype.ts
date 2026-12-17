import type { IAutoMovieMotionGround } from "@automovie/interface";

import type { AutoMovieArchetypeSea } from "../../core/AutoMovieArchetypeSea";

/**
 * The sea at a film second as the surface a vehicle law floats a hull on
 * (`AutoMovieMotionVehicle.drive`'s `surface`): its height under a world plan
 * position is the elevation above still water, the still water at world height
 * 0.
 */
export function surfaceSeaArchetype(
  sea: AutoMovieArchetypeSea.ISea,
  t: number,
): IAutoMovieMotionGround {
  return {
    height: (x: number, z: number): number => sea.elevation(x, z, t),
  };
}
