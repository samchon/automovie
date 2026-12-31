import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBanknote } from "../../../../templates/props/AutoMovieArchetypeBanknote";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { BANKNOTE } from "../handheld-accessories/BANKNOTE";
import { BANKNOTE_COLORS } from "../handheld-accessories/BANKNOTE_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { stackSites } from "./stackSites";

const { times } = MEASURE;

/** One banknote lying flat on its underside, its long side along `X`. */
export function declareBanknotePart(
  params: AutoMovieArchetypeBanknote.IPartParams = {},
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...BANKNOTE }, params);
  const { length, width, thickness } = size;
  const middle: IObjectPart.Measure = times(0.5, thickness);
  const pinch: IObjectPart.Measure = times(0.5, width);
  return declareObjectPart({
    kg,
    pieces: {
      note: boxPiece([length, thickness, width], {
        matter: "paper",
        kgPerM3: MATERIAL_DENSITIES.paper,
        color: params.colors?.note ?? BANKNOTE_COLORS.note,
        // Printed cotton paper, sized but not coated. Estimated.
        roughness: 0.85,
        at: [0, middle, pinch],
        mount: [0, 0, pinch],
        ...(params.sheet === undefined
          ? {}
          : { yields: { type: "sheet", along: "x", ...params.sheet } }),
      }),
    },
    ports: { top: { at: [0, thickness, 0] } },
    sites: stackSites(thickness, { type: "rectangle", width: length, depth: width }, {
      ...bodyGrip([0, middle, pinch], "x+z", length, middle, {}),
      matter: "paper",
    }),
  });
}
