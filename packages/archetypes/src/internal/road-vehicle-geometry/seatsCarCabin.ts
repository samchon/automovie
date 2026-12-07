import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { CAR_RECIPE_REAR_DOOR } from "./CAR_RECIPE_REAR_DOOR";
import { CAR_RECIPE_REAR_SGRP } from "./CAR_RECIPE_REAR_SGRP";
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
  l: ICarBodyLayout,
): void {
  const reference: IAutoMovieVector3 = l.reference;
  addCarCabinSeat(
    builder,
    l,
    "driverSeat",
    "driver",
    AutoMovieEngineVector3.create(reference.x, l.surface, reference.z),
    0.5,
    { left: "driverLeftRest", right: "accelerator" },
    { right: "rightSteeringGrip" },
  );
  addCarCabinSeat(
    builder,
    l,
    "passengerSeat",
    "passenger",
    AutoMovieEngineVector3.create(-reference.x, l.surface, reference.z),
    0.5,
    { left: "passengerLeftRest", right: "passengerRightRest" },
  );
  if (l.kind !== "van")
    addCarCabinSeat(
      builder,
      l,
      "rearSeat",
      "rear",
      AutoMovieEngineVector3.create(
        0,
        l.surface,
        l.door - CAR_RECIPE_REAR_DOOR + CAR_RECIPE_REAR_SGRP,
      ),
      l.d.width! - 0.3,
    );
}
