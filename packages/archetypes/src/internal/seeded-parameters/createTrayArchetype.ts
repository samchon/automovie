import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { AutoMovieArchetypeCarryBasket } from "../../props/AutoMovieArchetypeCarryBasket";

import { AutoMovieArchetypeServingTray } from "../../props/AutoMovieArchetypeServingTray";

import { AutoMovieArchetypeTray } from "../../props/AutoMovieArchetypeTray";

/**
 * Replay a saved tray variant with the original dimensions, identifier and
 * model choices.
 */
export function createTrayArchetype(
  params: AutoMovieArchetypeTray.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeTray.Affordance,
  AutoMovieArchetypeTray.Dimension
> {
  const kind: AutoMovieArchetypeTray.Kind = params.kind;

  // Saved inputs are a wider record. The selected producer checks them with its own draw.
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeTray.Kind,
      (
        params: AutoMovieArchetypeTray.IParams,
        seed?: number,
      ) => AutoMovieArchetype<
        AutoMovieArchetypeTray.Affordance,
        AutoMovieArchetypeTray.Dimension
      >
    >
  > = {
    tray: (p, s) =>
      AutoMovieArchetypeServingTray.create(
        {
          ...p,
          model: admitVariantOption("tray", "model", p.model, [
            "smorling",
            "grilltider",
            "smula",
          ] as const),
        },
        s,
      ),
    basket: (p, s) =>
      AutoMovieArchetypeCarryBasket.create(
        {
          ...p,
          model: admitVariantOption("tray", "model", p.model, [
            "risatorp25",
            "risatorp42",
          ] as const),
        },
        s,
      ),
  };
  return variants[kind](params, seed);
}
