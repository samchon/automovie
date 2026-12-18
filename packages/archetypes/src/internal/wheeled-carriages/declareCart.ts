import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { ICartChoices } from "./ICartChoices";
import type { ICartForm } from "./ICartForm";

/** A carrier of one kind, joined from the forms it is made of. */
export function declareCart(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeCart.Dimension,
    ICartChoices
  >,
  id: string | undefined,
  forms: readonly ICartForm[],
  derived: Readonly<
    Partial<Record<AutoMovieArchetypeCart.Dimension, number>>
  > = {},
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCart.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  const { kind } = dimensions.choices;
  return {
    id,
    name: AutoMovieArchetypeCart.NAMES[kind],
    dimensions,
    derived,
    parts: forms.flatMap((form) => form.parts),
    connections: forms.flatMap((form) => form.connections ?? []),
    joints: forms.flatMap((form) => form.joints ?? []),
    sites: forms.flatMap((form) => form.sites ?? []),
    repeats: forms.flatMap((form) => form.repeats ?? []),
    physics: {
      mass: dimensions.values.mass!,
      material: "composite",
      acoustic: kind === "trolley" || kind === "wheelbarrow" ? "metal" : "wood",
      ...AutoMovieArchetypeCart.RESTS[kind],
    },
  };
}
