import type { IAutoMovieAffordance, IAutoMovieVehicle } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { ICartAxleWheels } from "../wheeled-carriages/ICartAxleWheels";

/**
 * Read a drawn carrier's coupling, its axles and the wheels on them from its
 * contact sites. A carrier without a coupling reports that site.
 */
export function towedCartArchetype(
  cart: AutoMovieArchetype<AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension>,
): AutoMovieArchetype.IAdmission<IAutoMovieVehicle.ITowed<AutoMovieArchetypeCart.Affordance>> {
  const hitch: AutoMovieArchetype.IAdmission<IAutoMovieAffordance> = cart.affordanceResult("coupling");
  if (!hitch.success) return hitch;
  const coupling: IAutoMovieAffordance["frame"]["translation"] = { ...hitch.value.frame.translation };
  const steering: IAutoMovieAffordance | undefined = cart.affordances.find(
    (site: IAutoMovieAffordance): boolean => site.id === "frontAxle",
  );
  if (steering?.travel === undefined)
    return { success: true, value: { type: "towed", coupling, ...axle("leftSpin", "rightSpin") } };
  return {
    success: true,
    value: {
      type: "towed",
      coupling,
      ...axle("rearLeftSpin", "rearRightSpin"),
      front: {
        pivot: { ...steering.frame.translation },
        turn: "frontAxle",
        lock: steering.travel,
        pitch: "drawbarPitch",
        wheels: axle("frontLeftSpin", "frontRightSpin").wheels,
      },
    },
  };

  /** The axle's middle and its two wheels, which stand on the floor. */
  function axle(
    left: AutoMovieArchetypeCart.Affordance,
    right: AutoMovieArchetypeCart.Affordance,
  ): ICartAxleWheels {
    const { y, z }: IAutoMovieAffordance["frame"]["translation"] = cart.affordance(left).frame.translation;
    return {
      axle: { x: 0, y, z },
      wheels: [
        { spin: left, radius: y },
        { spin: right, radius: y },
      ],
    };
  }
}
