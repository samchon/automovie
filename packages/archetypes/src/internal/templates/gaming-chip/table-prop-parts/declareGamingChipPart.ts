import { GAMING_CHIP_REFERENCE } from "./GAMING_CHIP_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeGamingChip } from "../../../../templates/props/AutoMovieArchetypeGamingChip";
import { MEASURE } from "../authored-measures/MEASURE";
import { GAMING_CHIP_COLORS } from "../handheld-accessories/GAMING_CHIP_COLORS";
import { GAMING_CHIP_DRESS } from "../handheld-accessories/GAMING_CHIP_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { stackSites } from "./stackSites";

const { times } = MEASURE;

/** Density of the filled plastic of a chip, kg/m³. With it the reference chip has its mass. */
const FILLED: number = 2537;

/** One plastic chip lying flat on its underside. */
export function declareGamingChipPart(
  params: AutoMovieArchetypeGamingChip.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: Readonly<Record<AutoMovieArchetypeGamingChip.Dimension, number>> = GAMING_CHIP_REFERENCE;
  const { size, kg } = ownSizes(reference, params);
  const { diameter, thickness } = size;
  const radius: IObjectPart.Measure = times(0.5, diameter);
  const middle: IObjectPart.Point = [0, times(0.5, thickness), 0];
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        chip: rodPiece(radius, thickness, {
          matter: "plastic",
          kgPerM3: FILLED,
          color: params.colors?.chip ?? GAMING_CHIP_COLORS.chip,
          at: middle,
        }),
      },
      GAMING_CHIP_DRESS,
    ),
    ports: { top: { at: [0, thickness, 0] } },
    sites: stackSites(thickness, { type: "round", radius }, {
      ...bodyGrip(middle, "y+z", thickness, radius, {}),
      matter: "plastic",
    }),
  });
}
