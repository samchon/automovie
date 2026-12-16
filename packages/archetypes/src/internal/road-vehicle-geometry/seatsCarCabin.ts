import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_RECIPE_ROW_PITCH } from "./CAR_RECIPE_ROW_PITCH";
import type { CarEmission } from "./CarEmission";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { addCarCabinSeat } from "./addCarCabinSeat";

/**
 * The seats: the front pair and, except in a van, the rear bench, each with
 * its back on a reclining hinge.
 *
 * @param builder The car under construction.
 * @param l The layout.
 */
export function seatsCarCabin(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: Pick<ICarBodyLayout, "d" | "kind" | "reference" | "surface">,
  emission: CarEmission = "both",
): void {
  const reference: IAutoMovieVector3 = l.reference;
  addCarCabinSeat(
    builder,
    l,
    "driverSeat",
    "driver",
    AutoMovieCoreVector3.create(reference.x, l.surface, reference.z),
    0.5,
    { left: "driverLeftRest", right: "accelerator" },
    { right: "rightSteeringGrip" },
    emission,
  );
  addCarCabinSeat(
    builder,
    l,
    "passengerSeat",
    "passenger",
    AutoMovieCoreVector3.create(-reference.x, l.surface, reference.z),
    0.5,
    { left: "passengerLeftRest", right: "passengerRightRest" },
    undefined,
    emission,
  );
  if (l.kind !== "van")
    addCarCabinSeat(
      builder,
      l,
      "rearSeat",
      "rear",
      AutoMovieCoreVector3.create(
        0,
        l.surface,
        reference.z - CAR_RECIPE_ROW_PITCH,
      ),
      l.d.width! - 0.3,
      undefined,
      undefined,
      emission,
    );
}
