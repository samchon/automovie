import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/**
 * Lengths in metres of the closed curve that a cut across the wearer leaves on its surface, in
 * the four parts between the upright planes through the centre, one from front to back and one
 * from side to side. Any part of any wearer has them, such as a trunk, a limb or a horse's barrel.
 */
export interface IAutoMovieGarmentSection {
  /** Where both planes cross, inside the curve. */
  readonly center: IAutoMovieVector3;
  /** Spans along the section's left and front axes. Absent for arc measurements alone. */
  readonly shape?: IAutoMovieGarmentDeclaration.IPassageShape;
  readonly frontLeft: number;
  readonly frontRight: number;
  readonly backLeft: number;
  readonly backRight: number;
}
