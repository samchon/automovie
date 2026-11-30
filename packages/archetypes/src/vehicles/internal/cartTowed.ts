import type {
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { towingAxle } from "../../core/internal/towingAxle";
import type { AutoMovieArchetypeCart } from "../AutoMovieArchetypeCart";

/*
 * A drawn cart's towed sheet, read from its own affordances: the coupling, the
 * wheel axles and, for a four-wheeled kind, the front axle's turn and the
 * drawbar's hinge. Each wheel's radius is its centre's height above the floor
 * the cart stands on.
 * Parameter cart: A drawn kind from `AutoMovieArchetypeCart.create`.
 * Returns: The sheet.
 * For another producer, or wheels that do not share an axle.
 */
export function cartTowed(
  cart: AutoMovieArchetype<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
): IAutoMovieVehicle.ITowed<AutoMovieArchetypeCart.Affordance> {
  if (cart.archetype !== "cart")
    throw new RangeError("A towed sheet reads the cart producer's own model");
  const coupling: IAutoMovieVector3 = {
    ...cart.affordance("coupling").frame.translation,
  };
  function wheels(
    left: AutoMovieArchetypeCart.Affordance,
    right: AutoMovieArchetypeCart.Affordance,
  ): {
    axle: IAutoMovieVector3;
    wheels: IAutoMovieVehicle.IWheel<AutoMovieArchetypeCart.Affordance>[];
  } {
    const axle: IAutoMovieVector3 = towingAxle(
      cart.affordance(left),
      cart.affordance(right),
    );
    return {
      axle,
      wheels: [
        { spin: left, radius: axle.y },
        { spin: right, radius: axle.y },
      ],
    };
  }
  if (
    cart.affordances.every(
      (site: { id: string }): boolean => site.id !== "frontAxle",
    )
  )
    return { type: "towed", coupling, ...wheels("leftSpin", "rightSpin") };
  const rear: ReturnType<typeof wheels> = wheels(
    "rearLeftSpin",
    "rearRightSpin",
  );
  const front: ReturnType<typeof wheels> = wheels(
    "frontLeftSpin",
    "frontRightSpin",
  );
  const pitched: boolean = cart.affordances.some(
    (site: { id: string }): boolean => site.id === "drawbarPitch",
  );
  return {
    type: "towed",
    coupling,
    ...rear,
    front: {
      pivot: front.axle,
      turn: "frontAxle",
      lock: cart.affordance("frontAxle").travel!,
      ...(pitched ? { pitch: "drawbarPitch" as const } : {}),
      wheels: front.wheels,
    },
  };
}
