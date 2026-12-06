import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";

import { PROJECTILE_BANDS } from "../projectile-geometry/PROJECTILE_BANDS";
import type { IStageTokenConstructionModel } from "./IStageTokenConstructionModel";
import { PROJECTILE_MODELS } from "./PROJECTILE_MODELS";
import { PROJECTILE_UNITS } from "./PROJECTILE_UNITS";
import { STAGE_TOKEN_NAMES } from "./STAGE_TOKEN_NAMES";
import type { StageTokenConstructionBuild } from "./StageTokenConstructionBuild";

/**
 * Resolve an inert digital display token.
 *
 * The stored model record and original draw session preserve the silhouette's
 * scene identity, size and material.
 *
 * @param kind The historical profile label.
 * @param build The shape builder for the chosen profile, with its resolved
 *   dimensions.
 * @param params The model choice, admitted dimensions and scene identifier.
 * @param seed Uses the original named draw session to resolve omitted settings.
 * @returns The digital model and its authored contact frames.
 * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue profile
 *   cannot use.
 */
export function buildStageTokenConstruction(
  kind: AutoMovieArchetypeProjectile.Kind,
  params: Omit<AutoMovieArchetypeProjectile.IParams, "kind">,
  seed: number | undefined,
  build: StageTokenConstructionBuild,
): AutoMovieArchetype<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeProjectile.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeProjectile.Dimension>(
      "projectile",
      PROJECTILE_UNITS,
      seed,
      params,
    );

  // An arrow, a bolt and a round shot are each one read object whole; a band is drawn only for a figure its object does not give.
  const model: IStageTokenConstructionModel =
    draw.model<AutoMovieArchetypeProjectile.Model>(
      "model",
      params.model,
      PROJECTILE_MODELS[kind],
    );
  const d: Partial<Record<AutoMovieArchetypeProjectile.Dimension, number>> = {
    ...draw.dimensions(PROJECTILE_BANDS[kind], PROJECTILE_BANDS),
    ...model.figures,
  };

  // A stone's diameter is the sphere its drawn mass fills at its drawn specific gravity, water being 1000 kg per cubic metre: derived, not drawn.
  if (kind === "stone")
    d.diameter = draw.derive(
      "diameter",
      Math.cbrt((6 * d.mass!) / (Math.PI * d.gravity! * 1000)),
    );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeProjectile.Affordance,
    AutoMovieArchetypeProjectile.Dimension
  > = new AutoMovieArchetypeBuilder({
    material:
      kind === "ball"
        ? "lead"
        : kind === "roundShot"
          ? "iron"
          : kind === "stone"
            ? "stone"
            : "composite",
    acoustic: "metal",
    id: params.id,
    name: STAGE_TOKEN_NAMES[kind],
    draw,
  });
  return build(builder, d, model.name);
}
