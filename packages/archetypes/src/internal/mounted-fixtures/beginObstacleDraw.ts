import type { AutoMovieAcousticMaterial } from "@automovie/interface";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";
import type { AutoMovieArchetypeObstacle } from "../../architecture/AutoMovieArchetypeObstacle";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { TIE_SIZES } from "../track-construction/TIE_SIZES";
import { fixtureDrawObstacle } from "./fixtureDrawObstacle";

import type { IObstacleDrawObstacle } from "./IObstacleDrawObstacle";

/**
 * Admit a saved obstacle's section and length choices and draw its free
 * measurements.
 *
 * @param kind The fixed profile.
 * @param name The readable display name.
 * @param material The obstacle's physical material.
 * @param params The scene identifier, dimension overrides and optional
 *   crosstie sizes.
 * @param seed The seed for unresolved dimensions and choices.
 * @param acoustic Its acoustic class, which a composite declares.
 * @returns The dimensions and the builder awaiting the selected geometry.
 * @throws {AutoMovieArchetypeRefusal} For a model or dimension the given
 *   profile cannot admit.
 */
export function beginObstacleDraw<Id extends string>(
  kind: AutoMovieArchetypeObstacle.Kind,
  name: string,
  material: AutoMovieArchetypeMaterial.Kind,
  params: Omit<AutoMovieArchetypeObstacle.IParams, "kind">,
  seed?: number,
  acoustic?: AutoMovieAcousticMaterial,
): IObstacleDrawObstacle<Id> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeObstacle.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "obstacle",
      fixtureDrawObstacle,
      seed,
      params,
    );
  const section: Readonly<
    Partial<Record<AutoMovieArchetypeObstacle.Dimension, number>>
  > = draw.model("section", params.section, TIE_SIZES.section[kind]).figures;
  const length: Readonly<
    Partial<Record<AutoMovieArchetypeObstacle.Dimension, number>>
  > = draw.model(
    "tieLength",
    params.tieLength,
    TIE_SIZES.length[kind],
  ).figures;
  const d: Partial<Record<AutoMovieArchetypeObstacle.Dimension, number>> = {
    ...draw.dimensions(OBSTACLE_BANDS[kind], OBSTACLE_BANDS),
    ...section,
    ...length,
  };
  const builder: AutoMovieArchetypeBuilder<
    Id,
    AutoMovieArchetypeObstacle.Dimension
  > = new AutoMovieArchetypeBuilder({
    material,
    acoustic,
    id: params.id,
    name,
    draw,
  });
  return { builder, d };
}
