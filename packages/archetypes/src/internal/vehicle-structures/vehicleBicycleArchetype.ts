import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleTwoWheel,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBicycle } from "../../vehicles/land/AutoMovieArchetypeBicycle";
import { BICYCLE_LEAN } from "./BICYCLE_LEAN";

/**
 * The bicycle's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the bicycle's entity): a single-track
 * vehicle leaning into its turns up to `BICYCLE_LEAN`, its root at the bottom
 * bracket ahead of the rear tyre's contact by the chain stay's run, both wheels
 * rolling on their spins, and the crank driving the rear wheel through the
 * gear.
 *
 * @param bicycle The bicycle.
 * @param gears The gears the rider shifts through; the compact road chainset's
 *   34 teeth on the cassette's 17 when absent.
 * @returns The bicycle's vehicle sheet.
 * @throws {RangeError} For a bicycle with no drawn head angle.
 */
export function vehicleBicycleArchetype(
  bicycle: AutoMovieArchetype<AutoMovieArchetypeBicycle.Affordance, AutoMovieArchetypeBicycle.Dimension>,
  gears: IAutoMovieVehicle.IGear[] = [{ chainring: 34, sprocket: 17 }],
): IAutoMovieVehicleTwoWheel<AutoMovieArchetypeBicycle.Affordance> {
  const rear: number = bicycle.affordance("rearSpin").frame.translation.z;
  const fore: IAutoMovieVector3 =
    bicycle.affordance("frontSpin").frame.translation;
  // Each wheel stands on the ground, so its axle's height is its radius.
  const radius: number = fore.y;
  const headAngle: number | undefined = bicycle.dimensions.headAngle;
  if (headAngle === undefined)
    throw new RangeError("A bicycle's vehicle sheet needs its drawn head angle");
  return {
    type: "two-wheel",
    // From the rear axle to the front one, as the compiled model places them.
    wheelbase: AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { fore: 1 } },
          { factor: -1, powers: { rear: 1 } },
        ],
      },
      { fore: fore.z, rear },
    ),
    rear: AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: -1, powers: { rear: 1 } }] },
      { rear },
    ),
    // The steering axis's rake from vertical.
    caster: AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 90 }, { factor: -1, powers: { head: 1 } }] },
      { head: headAngle },
    ),
    lean: BICYCLE_LEAN,
    wheels: [
      { spin: "frontSpin", radius },
      { spin: "rearSpin", radius },
    ],
    chain: { crank: "crank", driven: "rearSpin", gears },
  };
}
