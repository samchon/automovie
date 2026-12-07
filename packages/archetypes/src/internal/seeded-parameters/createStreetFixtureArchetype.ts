import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { admitVariantOption } from "./admitVariantOption";

import { createBollardArchetype } from "../street-fixtures/createBollardArchetype";

import { createFireHydrantArchetype } from "../street-fixtures/createFireHydrantArchetype";

import { createLampPostArchetype } from "../street-fixtures/createLampPostArchetype";

import { createSignPostArchetype } from "../street-fixtures/createSignPostArchetype";

import { createTrafficConeArchetype } from "../street-fixtures/createTrafficConeArchetype";

import type { AutoMovieArchetypeStreetFixture } from "../../architecture/AutoMovieArchetypeStreetFixture";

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
      createTrafficConeArchetype(
        {
          ...p,
          model: admitVariantOption("streetFixture", "model", p.model, [
            "cone 18 in",
            "cone 28 in",
          ]),
        },
        s,
      ),
    bollard: (p, s) =>
      createBollardArchetype(
        {
          ...p,
          model: admitVariantOption("streetFixture", "model", p.model, [
            "R-1007-04",
            "R-1007-06",
            "R-1007-08",
            "R-1007-10",
          ]),
        },
        s,
      ),
    hydrant: ({ model: _model, ...rest }, s) =>
      createFireHydrantArchetype(rest, s),
    lampPost: ({ model: _model, ...rest }, s) =>
      createLampPostArchetype(rest, s),
    signPost: (p, s) =>
      createSignPostArchetype(
        {
          ...p,
          model: admitVariantOption("streetFixture", "model", p.model, [
            "STOP 30 in",
            "STOP 36 in",
          ]),
        },
        s,
      ),
  };
  return variants[kind](params, seed);
}
