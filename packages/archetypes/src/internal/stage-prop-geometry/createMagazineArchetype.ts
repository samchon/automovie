import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { MAGAZINE_BANDS } from "./MAGAZINE_BANDS";
import { MAGAZINE_UNITS } from "./MAGAZINE_UNITS";
import { declareMagazine } from "./declareMagazine";

type Dimension = AutoMovieArchetypeMagazine.Dimension;

/** Declare a pistol's or a rifle's box magazine. */
export function createMagazineArchetype(
  params: AutoMovieArchetypeMagazine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMagazine.Affordance, Dimension> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.length !== undefined) fixed.length = params.length;
  if (params.width !== undefined) fixed.width = params.width;
  if (params.depth !== undefined) fixed.depth = params.depth;
  if (params.mass !== undefined) fixed.mass = params.mass;
  return declareMagazine(params, {
    family: "magazine",
    units: MAGAZINE_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          pistol: { bands: MAGAZINE_BANDS.pistol },
          rifle: { bands: MAGAZINE_BANDS.rifle },
        },
      },
    },
  });
}
