import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { ArchetypeTowingSupport } from "./ArchetypeTowingSupport";

import { towingAxle } from "./towingAxle";

import type { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";

/**
 * The cart's declared wheel and pivot support, for the support options of
 * `AutoMovieArchetypeRide.towed`.
 */
export function towingCartArchetype(
  cart: AutoMovieArchetype<AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension>,
): ArchetypeTowingSupport<AutoMovieArchetypeCart.Affordance> {
  if (cart.archetype !== "cart")
    throw new RangeError(
      "Cart towing geometry requires the actual cart producer",
    );
  const steered: boolean = cart.affordances.some(
    (contact: { id: string }): boolean => contact.id === "frontAxle",
  );
  if (!steered)
    return {
      kind: "singleAxle",
      axle: towingAxle(
        cart.affordance("leftSpin"),
        cart.affordance("rightSpin"),
      ),
    };
  const front: ReturnType<typeof towingAxle> = towingAxle(
    cart.affordance("frontLeftSpin"),
    cart.affordance("frontRightSpin"),
  );
  const pivot: typeof front = cart.affordance("frontAxle").frame.translation;
  if (front.x !== pivot.x || front.y !== pivot.y || front.z !== pivot.z)
    throw new RangeError(
      "The actual front steering pivot must lie on the declared wheel axle",
    );
  return {
    kind: "fixedGround",
    axle: towingAxle(
      cart.affordance("rearLeftSpin"),
      cart.affordance("rearRightSpin"),
    ),
    front: { pivot: { ...pivot }, turn: "frontAxle" },
    pitch: "drawbarPitch",
  };
}
