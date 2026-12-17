import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { CarEmission } from "./CarEmission";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { bedCarRear } from "./bedCarRear";
import { bootCarRear } from "./bootCarRear";
import { vanCarRear } from "./vanCarRear";

/**
 * The class's rear: the boot of a sedan or a hatchback, the van's cargo body,
 * the pickup's bed.
 *
 * @param builder The car under construction.
 * @param l The layout.
 */
export function buildCarRear(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: Pick<ICarBodyLayout, "kind" | "d" | "half" | "back" | "rear" | "floor" | "belt" | "top" | "side" | "pillar">,
  emission: CarEmission = "both",
): void {
  if (l.kind === "sedan" || l.kind === "hatchback")
    bootCarRear(builder, l, emission);
  else if (l.kind === "van") vanCarRear(builder, l, emission);
  else bedCarRear(builder, l, emission);
}
