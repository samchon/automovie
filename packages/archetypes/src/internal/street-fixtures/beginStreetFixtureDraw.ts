import type { AutoMovieAcousticMaterial } from "@automovie/interface";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";
import type { AutoMovieArchetypeStreetFixture } from "../../architecture/AutoMovieArchetypeStreetFixture";
import { STREET_FIXTURE_BANDS } from "./STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_MODELS } from "./STREET_FIXTURE_MODELS";
import { fixtureDrawStreetFixture } from "../mounted-fixtures/fixtureDrawStreetFixture";

import type { IStreetFixtureDrawFixture } from "./IStreetFixtureDrawFixture";

/**
 * Pick a whole recorded model id where available and draw the fixture's other
 * measurements.
 *
 * @param kind The fixture's fixed profile.
 * @param name The readable display name.
 * @param material Its physical material.
 * @param params The scene identifier, dimension overrides and optional model.
 * @param seed The seed for unresolved choices.
 * @param acoustic Its acoustic class, which a composite declares.
 * @returns The dimensions and a builder for the selected fixture.
 * @throws {AutoMovieArchetypeRefusal} For a supplied model or dimension the
 *   fixed fixture cannot admit.
 */
export function beginStreetFixtureDraw<Id extends string>(
  kind: AutoMovieArchetypeStreetFixture.Kind,
  name: string,
  material: AutoMovieArchetypeMaterial.Kind,
  params: Omit<AutoMovieArchetypeStreetFixture.IParams, "kind">,
  seed?: number,
  acoustic?: AutoMovieAcousticMaterial,
): IStreetFixtureDrawFixture<Id> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeStreetFixture.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "streetFixture",
      fixtureDrawStreetFixture,
      seed,
      params,
    );
  const model: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypeStreetFixture.Model,
    AutoMovieArchetypeStreetFixture.Dimension
  > = draw.model("model", params.model, STREET_FIXTURE_MODELS[kind]);
  const d: Partial<
    Record<AutoMovieArchetypeStreetFixture.Dimension, number>
  > = {
    ...draw.dimensions(STREET_FIXTURE_BANDS[kind], STREET_FIXTURE_BANDS),
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    Id,
    AutoMovieArchetypeStreetFixture.Dimension
  > = new AutoMovieArchetypeBuilder({
    material,
    acoustic,
    id: params.id,
    name: model.name === undefined ? name : `${name} ${model.name}`,
    draw,
  });
  return { builder, d };
}
