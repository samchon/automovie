import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { pedalsCarCabin } from "./pedalsCarCabin";
import { steeringCarCabin } from "./steeringCarCabin";

/**
 * The driver's controls: the steering wheel and the accelerator. The brake,
 * the gear lever, the mirror and the belt grip are not built until a source
 * places them.
 *
 * @param builder The car under construction.
 * @param l The layout.
 */
export function controlsCarCabin(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: ICarBodyLayout,
): void {
  steeringCarCabin(builder, l);
  pedalsCarCabin(builder, l);
}
