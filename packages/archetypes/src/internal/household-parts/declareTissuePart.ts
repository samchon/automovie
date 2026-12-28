import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTissue } from "../../models/props/household/AutoMovieArchetypeTissue";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { TISSUE_COLORS } from "../handheld-accessories/TISSUE_COLORS";
import { declareLoosePart } from "../object-parts/declareLoosePart";
import { ownSizes } from "../object-parts/ownSizes";
import { clothPinch } from "./clothPinch";
import { flatPanel } from "./flatPanel";
import { limpSheet } from "./limpSheet";

/** Mass of an opened facial tissue, kilograms per square metre, by the reference one. */
const PLIES: number = 0.037;

/** One tissue that lies flat and loose. */
export function declareTissuePart(
  params: AutoMovieArchetypeTissue.IPartParams,
  reference: typeof AutoMovieArchetypeTissue.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { width, length, thickness } = size;
  return declareLoosePart({
    ...flatPanel([width, thickness, length], PLIES),
    ...limpSheet(params.sheet),
    ...(kg !== undefined ? { kg } : {}),
    matter: "paper",
    color: params.colors?.sheet ?? TISSUE_COLORS.sheet,
    drawing: APPARATUS_DRESSES.matY,
    sites: {
      grip: {
        ...clothPinch([0, scaled<string>(0.5, thickness), 0], thickness),
        matter: "paper",
      },
      face: {
        at: [0, thickness, 0],
        surface: { type: "rectangle", width, depth: length },
        matter: "paper",
      },
    },
  });
}
