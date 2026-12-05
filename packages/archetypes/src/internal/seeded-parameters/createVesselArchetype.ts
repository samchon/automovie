import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { AutoMovieArchetypeAshtray } from "../../props/AutoMovieArchetypeAshtray";

import { AutoMovieArchetypeBowl } from "../../props/AutoMovieArchetypeBowl";

import { AutoMovieArchetypeCookingPot } from "../../props/AutoMovieArchetypeCookingPot";

import { AutoMovieArchetypeVase } from "../../props/AutoMovieArchetypeVase";

import { AutoMovieArchetypeVessel } from "../../props/AutoMovieArchetypeVessel";

/** Build the named vessel selected by a saved recipe. */
export function createVesselArchetype(
  params: AutoMovieArchetypeVessel.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeVessel.Affordance,
  AutoMovieArchetypeVessel.Dimension
> {
  const kind: AutoMovieArchetypeVessel.Kind = params.kind;

  // Saved inputs are a wider record. The selected producer checks them with its own draw.
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeVessel.Kind,
      (
        params: AutoMovieArchetypeVessel.IParams,
        seed?: number,
      ) => AutoMovieArchetype<
        AutoMovieArchetypeVessel.Affordance,
        AutoMovieArchetypeVessel.Dimension
      >
    >
  > = {
    bowl: (p, s) =>
      AutoMovieArchetypeBowl.create(
        {
          ...p,
          model: admitVariantOption("vessel", "model", p.model, [
            "ikea365",
            "sunnyDay18",
            "sunnyDayCereal",
          ] as const),
        },
        s,
      ),
    ashtray: (p, s) =>
      AutoMovieArchetypeAshtray.create(
        {
          ...p,
          model: admitVariantOption("vessel", "model", p.model, [
            "nachtmann",
            "harris",
          ] as const),
        },
        s,
      ),
    saucepan: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeCookingPot.create({ ...rest, kind: "saucepan" }, s),
    stockpot: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeCookingPot.create({ ...rest, kind: "stockpot" }, s),
    vase: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeVase.create(rest, s),
  };
  return variants[kind](params, seed);
}
