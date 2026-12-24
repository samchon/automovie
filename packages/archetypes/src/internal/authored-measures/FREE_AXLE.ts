import type { IAutoMovieRigStrength } from "@automovie/interface";

/**
 * The strength of an axle that turns freely: nothing on it drives or holds it.
 *
 * A joint with a motor, a brake or a crank states what that exerts instead, and
 * nothing while it is unknown.
 */
export const FREE_AXLE: IAutoMovieRigStrength = {
  raising: { most: 0 },
  lowering: { most: 0 },
};
