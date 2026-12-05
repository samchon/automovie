import type {
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleTwoWheel,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

import { AutoMovieArchetypeBicycle } from "../../vehicles/AutoMovieArchetypeBicycle";

/**
 * The bicycle's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the bicycle's entity): a single-track
 * vehicle leaning into its turns up to `LEAN`, its root at the bottom bracket
 * ahead of the rear tyre's contact by the chain stay's run, both wheels rolling
 * on their spins, and the crank driving the rear wheel through the gear.
 */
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
