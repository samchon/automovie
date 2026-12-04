import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { AutoMovieArchetypeBaseballBat } from "../../sport/AutoMovieArchetypeBaseballBat";

import { AutoMovieArchetypePracticeBaton } from "../../weapons/AutoMovieArchetypePracticeBaton";

import { AutoMovieArchetypeClub } from "../../weapons/AutoMovieArchetypeClub";

/** Reads a saved club recipe using its canonical producer. */
export function createClubArchetype(
  params: AutoMovieArchetypeClub.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeClub.Affordance,
  AutoMovieArchetypeClub.Dimension
> {
  const kind: AutoMovieArchetypeClub.Kind = params.kind;

  // The stored input can carry any former choice. The selected draw admits only its own profile.
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeClub.Kind,
      (
        params: AutoMovieArchetypeClub.IParams,
        seed?: number,
      ) => AutoMovieArchetype<
        AutoMovieArchetypeClub.Affordance,
        AutoMovieArchetypeClub.Dimension
      >
    >
  > = {
    bat: (p, s) =>
      AutoMovieArchetypeBaseballBat.create(
        {
          ...p,
          model: admitVariantOption("club", "model", p.model, [
            "s154",
            "s155",
            "t153",
            "t156",
          ] as const),
        },
        s,
      ),
    baton: (p, s) =>
      AutoMovieArchetypePracticeBaton.create(
        {
          ...p,
          model: admitVariantOption("club", "model", p.model, [
            "mp24",
            "mp26",
          ] as const),
        },
        s,
      ),
  };
  return variants[kind](params, seed);
}
