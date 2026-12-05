import type { IAutoMovieVector3, IAutoMovieVehicle } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { towingAxle } from "./towingAxle";

import type { ICartAxleWheels } from "../wheeled-carriages/ICartAxleWheels";

import type { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";

/**
 * The cart's towed sheet, which `AutoMovieMotionVehicle.tow` trails behind the
 * horse, team or vehicle that draws it.
 */
export function towedCartArchetype(
  cart: AutoMovieArchetype<AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension>,
): IAutoMovieVehicle.ITowed<AutoMovieArchetypeCart.Affordance> {
  if (cart.archetype !== "cart")
    throw new RangeError("A towed sheet reads the cart producer's own model");
  const coupling: IAutoMovieVector3 = {
    ...cart.affordance("coupling").frame.translation,
  };
  function wheels(left: AutoMovieArchetypeCart.Affordance, right: AutoMovieArchetypeCart.Affordance): ICartAxleWheels {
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
  const rear: ICartAxleWheels = wheels("rearLeftSpin", "rearRightSpin");
  const front: ICartAxleWheels = wheels("frontLeftSpin", "frontRightSpin");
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
