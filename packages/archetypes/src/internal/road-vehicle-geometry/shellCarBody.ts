import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { frontCarBody } from "./frontCarBody";
import { roofCarBody } from "./roofCarBody";

/**
 * The shell: the floor, the front bumper, the bonnet rising from its leading
 * edge to the windscreen's foot with its lid on a hinge and a grip at the
 * lid's leading edge, and the roof on its pillars; `CarRear` builds what the
 * class carries behind the cabin.
 *
 * @param builder The car under construction.
 * @param l The layout.
 */
export function shellCarBody(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: ICarBodyLayout,
): void {
  frontCarBody(builder, l);
  roofCarBody(builder, l);
}
