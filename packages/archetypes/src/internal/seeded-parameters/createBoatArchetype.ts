import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { AutoMovieArchetypeCanoe } from "../../vehicles/AutoMovieArchetypeCanoe";

import { AutoMovieArchetypePullingBoat } from "../../vehicles/AutoMovieArchetypePullingBoat";

import { AutoMovieArchetypeRowboat } from "../../vehicles/AutoMovieArchetypeRowboat";

import { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";

/** Build the selected open boat and its named contacts. */
export function createBoatArchetype(
  params: AutoMovieArchetypeBoat.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBoat.Affordance,
  AutoMovieArchetypeBoat.Dimension
> {
  const kind: AutoMovieArchetypeBoat.Kind = params.kind;
  // The selected producer validates its options from the saved parameter union.
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeBoat.Kind,
      (
        params: AutoMovieArchetypeBoat.IParams,
        seed?: number,
      ) => AutoMovieArchetype<
        AutoMovieArchetypeBoat.Affordance,
        AutoMovieArchetypeBoat.Dimension
      >
    >
  > = {
    rowboat: (p, s) =>
      AutoMovieArchetypeRowboat.create(
        {
          ...p,
          model: admitVariantOption("boat", "model", p.model, [
            "thamesSkiff",
            "whitehallSkiff",
            "whitehall17",
          ] as const),
        },
        s,
      ),
    canoe: (p, s) =>
      AutoMovieArchetypeCanoe.create(
        {
          ...p,
          model: admitVariantOption("boat", "model", p.model, [
            "prospector16",
            "discovery169",
            "spiritII",
            "minnesotaII",
          ] as const),
        },
        s,
      ),
    launch: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypePullingBoat.create(rest, s),
  };
  return variants[kind](params, seed);
}
