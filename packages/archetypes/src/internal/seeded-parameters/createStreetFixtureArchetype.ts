import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { AutoMovieArchetypeBollard } from "../../architecture/AutoMovieArchetypeBollard";

import { AutoMovieArchetypeFireHydrant } from "../../architecture/AutoMovieArchetypeFireHydrant";

import { AutoMovieArchetypeLampPost } from "../../architecture/AutoMovieArchetypeLampPost";

import { AutoMovieArchetypeSignPost } from "../../architecture/AutoMovieArchetypeSignPost";

import { AutoMovieArchetypeTrafficCone } from "../../architecture/AutoMovieArchetypeTrafficCone";

import { AutoMovieArchetypeStreetFixture } from "../../architecture/AutoMovieArchetypeStreetFixture";

/** Read a saved streetFixture recipe and call the corresponding fixed producer. */
export function createStreetFixtureArchetype(
  params: AutoMovieArchetypeStreetFixture.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStreetFixture.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  const kind: AutoMovieArchetypeStreetFixture.Kind = params.kind;
  // Saved recipes may state any model. The canonical draw checks it against this kind's table.
  // The saved input spans every variant, so each variant narrows its own kind
  // and model against the lists it makes before it draws.
  const variants: Readonly<
    Record<
      AutoMovieArchetypeStreetFixture.Kind,
      (
        params: AutoMovieArchetypeStreetFixture.IParams,
        seed?: number,
      ) => AutoMovieArchetype<
        AutoMovieArchetypeStreetFixture.Affordance,
        AutoMovieArchetypeStreetFixture.Dimension
      >
    >
  > = {
    trafficCone: (p, s) =>
      AutoMovieArchetypeTrafficCone.create(
        {
          ...p,
          model: admitVariantOption("streetFixture", "model", p.model, [
            "cone 18 in",
            "cone 28 in",
          ] as const),
        },
        s,
      ),
    bollard: (p, s) =>
      AutoMovieArchetypeBollard.create(
        {
          ...p,
          model: admitVariantOption("streetFixture", "model", p.model, [
            "R-1007-04",
            "R-1007-06",
            "R-1007-08",
            "R-1007-10",
          ] as const),
        },
        s,
      ),
    hydrant: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeFireHydrant.create(rest, s),
    lampPost: ({ model: _model, ...rest }, s) =>
      AutoMovieArchetypeLampPost.create(rest, s),
    signPost: (p, s) =>
      AutoMovieArchetypeSignPost.create(
        {
          ...p,
          model: admitVariantOption("streetFixture", "model", p.model, [
            "STOP 30 in",
            "STOP 36 in",
          ] as const),
        },
        s,
      ),
  };
  return variants[kind](params, seed);
}
