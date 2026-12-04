import type {
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleTwoWheel,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

import { AutoMovieArchetypeBicycle } from "../../vehicles/AutoMovieArchetypeBicycle";

export function vehicleBicycleArchetype(
  bicycle: AutoMovieArchetype<AutoMovieArchetypeBicycle.Affordance, AutoMovieArchetypeBicycle.Dimension>,
  gears: IAutoMovieVehicle.IGear[] = [{ chainring: 34, sprocket: 17 }],
): IAutoMovieVehicleTwoWheel<AutoMovieArchetypeBicycle.Affordance> {
  const radius: number = bicycle.dimensions.wheelDiameter! / 2;
  const rear: number = bicycle.affordance("rearSpin").frame.translation.z;
  const fore: IAutoMovieVector3 =
    bicycle.affordance("frontSpin").frame.translation;
  const grip: IAutoMovieVector3 =
    bicycle.affordance("leftGrip").frame.translation;
  return {
    type: "two-wheel",
    wheelbase: fore.z - rear,
    rear: -rear,
    caster:
      Math.atan2(fore.z - (grip.z - AutoMovieArchetypeBicycle.HEAD.back), grip.y - AutoMovieArchetypeBicycle.HEAD.drop - fore.y) /
      AutoMovieArchetypeUnits.DEGREE,
    lean: AutoMovieArchetypeBicycle.LEAN,
    wheels: [
      { spin: "frontSpin", radius },
      { spin: "rearSpin", radius },
    ],
    chain: { crank: "crank", driven: "rearSpin", gears },
  };
}
