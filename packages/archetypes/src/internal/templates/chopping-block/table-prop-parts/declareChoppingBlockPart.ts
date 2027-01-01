import { CHOPPING_BLOCK_REFERENCE } from "./CHOPPING_BLOCK_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeChoppingBlock } from "../../../../templates/props/AutoMovieArchetypeChoppingBlock";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { CHOPPING_BLOCK_COLORS } from "../handheld-accessories/CHOPPING_BLOCK_COLORS";
import { CHOPPING_BLOCK_DRESS } from "../handheld-accessories/CHOPPING_BLOCK_DRESS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

const { times } = MEASURE;

/** A sawn round of pine standing on its end, on which logs are split. */
export function declareChoppingBlockPart(
  params: AutoMovieArchetypeChoppingBlock.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: Readonly<Record<AutoMovieArchetypeChoppingBlock.Dimension, number>> = CHOPPING_BLOCK_REFERENCE;
  const { size, kg } = ownSizes(reference, params);
  const { radius, height } = size;
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        round: rodPiece(radius, height, {
          matter: "wood",
          kgPerM3: MATERIAL_DENSITIES.pine,
          color: params.colors?.wood ?? CHOPPING_BLOCK_COLORS.wood,
          roughness: SURFACE_ROUGHNESS.sawnWood,
          at: [0, times(0.5, height), 0],
        }),
      },
      CHOPPING_BLOCK_DRESS,
    ),
    ports: { top: { at: [0, height, 0] } },
    sites: { top: { at: [0, height, 0], surface: { type: "round", radius }, matter: "wood" } },
  });
}
