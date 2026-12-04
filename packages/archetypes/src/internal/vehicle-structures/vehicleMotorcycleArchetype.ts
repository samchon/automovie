import type { IAutoMovieVehicleTwoWheel } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

import { AutoMovieArchetypeMotorcycle } from "../../vehicles/AutoMovieArchetypeMotorcycle";

export function vehicleMotorcycleArchetype(
  machine: AutoMovieArchetype<AutoMovieArchetypeMotorcycle.Affordance, AutoMovieArchetypeMotorcycle.Dimension>,
): IAutoMovieVehicleTwoWheel<AutoMovieArchetypeMotorcycle.Affordance> {
  const d: Readonly<Partial<Record<AutoMovieArchetypeMotorcycle.Dimension, number>>> = machine.dimensions;
  return {
    type: "two-wheel",
    wheelbase: d.wheelbase!,
    rear: d.wheelbase! / 2,
    caster:
      Math.atan2(
        AutoMovieArchetypeMotorcycle.FORK.back,
        d.seatHeight! + AutoMovieArchetypeMotorcycle.FORK.rise - d.frontWheelDiameter! / 2,
      ) / AutoMovieArchetypeUnits.DEGREE,
    lean: AutoMovieArchetypeMotorcycle.LEAN,
    wheels: [],
  };
}
