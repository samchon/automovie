import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { touching } from "../contact-surfaces/touching";
import { CART_TOWED } from "../towing-geometry/CART_TOWED";
import { CART_NAMES } from "./CART_NAMES";
import { CART_RESTS } from "./CART_RESTS";
import type { ICartForm } from "./ICartForm";

/**
 * A carrier of one kind, joined from the forms it is made of.
 *
 * @todo A trolley and a wheelbarrow state no running gear. The compiler reads that
 *   of a steered, a tracked and a towed carrier, and none of one whose castors
 *   turn freely as it is pushed. Such a one states where these two roll.
 */
export function declareCart(
  kind: AutoMovieArchetypeCart.Kind,
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeCart.Dimension>,
  forms: readonly ICartForm[],
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCart.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  const pushed = kind === "trolley" || kind === "wheelbarrow";
  return {
    type: "model",
    id: params.id ?? "cart",
    location: params.location,
    name: CART_NAMES[kind],
    draw,
    ...(pushed ? {} : { runningGear: CART_TOWED }),
    parts: forms.flatMap((form) => form.parts),
    connections: forms.flatMap((form) => form.connections ?? []),
    joints: forms.flatMap((form) => form.joints ?? []),
    sites: touching(forms.flatMap((form) => form.sites ?? [])),
    repeats: forms.flatMap((form) => form.repeats ?? []),
    relations: forms.flatMap((form) => form.relations ?? []),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: pushed ? "metal" : "wood",
      ...CART_RESTS[kind],
    },
  };
}
