import type { IAutoMovieRigComfortRows } from "./IAutoMovieRigComfortRows";
import type { IAutoMovieRigComfortSquare } from "./IAutoMovieRigComfortSquare";

/**
 * How unwelcome the values of one coordinate are to its body.
 *
 * It is a cost and no limit: of several answers that serve every wish equally,
 * the one with the least sum over all coordinates is taken. It is a number
 * without a unit of its own, and those of all coordinates of one rig share one
 * scale. It is measured or published for the body, and never set for an act. The
 * moment that draws a joint back is no measure of it.
 *
 * It decides only what nobody has stated, and its answer is no promise of a natural
 * look. How a body turns into a blow or carries a free limb is stated by the act.
 *
 * This form is open to change until the plans that are built on it have been
 * compared.
 */
export type IAutoMovieRigComfort = IAutoMovieRigComfortSquare | IAutoMovieRigComfortRows;
