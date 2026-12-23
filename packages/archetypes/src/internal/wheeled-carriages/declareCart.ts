import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_NAMES } from "./CART_NAMES";
import { CART_RESTS } from "./CART_RESTS";
import { CART_TOWED } from "../towing-geometry/CART_TOWED";
import type { ICartForm } from "./ICartForm";

/** A carrier of one kind, joined from the forms it is made of. */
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
    sites: forms.flatMap((form) => form.sites ?? []),
    repeats: forms.flatMap((form) => form.repeats ?? []),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: pushed ? "metal" : "wood",
      ...CART_RESTS[kind],
    },
  };
}
