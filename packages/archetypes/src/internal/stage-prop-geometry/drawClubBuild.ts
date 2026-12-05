import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeClub } from "../../weapons/AutoMovieArchetypeClub";

import type { ClubBuildDrawMaterial } from "./ClubBuildDrawMaterial";
import type { IClubBuildDrawResult } from "./IClubBuildDrawResult";
import { CLUB_BUILD_UNITS } from "./CLUB_BUILD_UNITS";
import { CLUB_BUILD_MODELS } from "./CLUB_BUILD_MODELS";
import { CLUB_BUILD_BANDS } from "./CLUB_BUILD_BANDS";

/**
 * Draw the bat or screen practice profile under its original club namespace.
 */
export function drawClubBuild(
  kind: AutoMovieArchetypeClub.Kind,
  params: Readonly<Omit<AutoMovieArchetypeClub.IParams, "kind">>,
  seed: number | undefined,
  name: string,
  material: ClubBuildDrawMaterial,
): IClubBuildDrawResult {
  const drawClubBuild: AutoMovieArchetypeDrawSession<AutoMovieArchetypeClub.Dimension> =
    new AutoMovieArchetypeDrawSession("club", CLUB_BUILD_UNITS, seed, params);
  const model: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypeClub.Model,
    AutoMovieArchetypeClub.Dimension
  > = drawClubBuild.model("model", params.model, CLUB_BUILD_MODELS[kind]);
  const d: Partial<Record<AutoMovieArchetypeClub.Dimension, number>> = {
    ...drawClubBuild.dimensions(CLUB_BUILD_BANDS[kind], CLUB_BUILD_BANDS),
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeClub.Affordance,
    AutoMovieArchetypeClub.Dimension
  > = new AutoMovieArchetypeBuilder({ material, id: params.id, name, draw: drawClubBuild });
  return { builder, d };
}
