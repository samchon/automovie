import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_RECIPE_BALL } from "./CAR_RECIPE_BALL";
import { CAR_RECIPE_HIP } from "./CAR_RECIPE_HIP";
import { CAR_RECIPE_OCCUPANT } from "./CAR_RECIPE_OCCUPANT";
import { CAR_RECIPE_PARTITION_SEAT } from "./CAR_RECIPE_PARTITION_SEAT";
import { CAR_RECIPE_PILLAR_SGRP } from "./CAR_RECIPE_PILLAR_SGRP";
import { CAR_RECIPE_ROW_PITCH } from "./CAR_RECIPE_ROW_PITCH";
import { CAR_RECIPE_WHEEL_AFT } from "./CAR_RECIPE_WHEEL_AFT";
import { CAR_RECIPE_WHEEL_HEIGHT } from "./CAR_RECIPE_WHEEL_HEIGHT";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import type { ICarShell } from "./ICarShell";
import { pedalPlaneCarRecipe } from "./pedalPlaneCarRecipe";
import { seatAftCarRecipe } from "./seatAftCarRecipe";

/** Locate seats and controls from the cabin stations and heel height. */
export function layoutCarCabin(
  kind: AutoMovieArchetypeCar.Kind,
  side: number,
  d: Pick<ICarBodyLayout["d"], "seatHeight">,
  { floor, pillar, back }: Pick<ICarShell, "floor" | "pillar" | "back">,
): Pick<ICarBodyLayout, "reference" | "heel" | "ball" | "pedal" | "wheel" | "surface"> {
  // Translate the seating package and its controls together, preserving
  // the front-to-rear row pitch and all seat-relative reach distances.
  const sz: number =
    kind === "van"
      ? pillar + CAR_RECIPE_PARTITION_SEAT
      : kind === "pickup"
        ? back + CAR_RECIPE_PARTITION_SEAT + CAR_RECIPE_ROW_PITCH
        : pillar + CAR_RECIPE_PILLAR_SGRP;
  const sy: number = floor + d.seatHeight!;
  const sx: number = side * CAR_RECIPE_OCCUPANT;

  // SAE J1516: the ball of foot lies its tool reference distance ahead of the seating reference point, and the heel point 203 mm back down the pedal plane from it.
  const pedal: number = pedalPlaneCarRecipe(d.seatHeight!);
  const slope: number = pedal * AutoMovieArchetypeUnits.DEGREE;
  const ball: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    sx,
    floor + CAR_RECIPE_BALL * Math.sin(slope),
    sz + seatAftCarRecipe(d.seatHeight!),
  );
  const heel: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    sx,
    floor,
    ball.z - CAR_RECIPE_BALL * Math.cos(slope),
  );

  // The steering wheel from the ball of foot and the heel point.
  const wheel: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    sx,
    heel.y + CAR_RECIPE_WHEEL_HEIGHT,
    ball.z - CAR_RECIPE_WHEEL_AFT,
  );
  return {
    reference: AutoMovieCoreVector3.create(sx, sy, sz),
    heel,
    ball,
    pedal,
    wheel,
    surface: sy - CAR_RECIPE_HIP,
  };
}
