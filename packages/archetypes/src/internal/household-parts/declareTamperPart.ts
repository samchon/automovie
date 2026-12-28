import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { scaled } from "../authored-measures/scaled";
import { BAR_HOSPITALITY_COLORS } from "../bar-hospitality/BAR_HOSPITALITY_COLORS";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { tamperPieces } from "./tamperPieces";

/** A loose tamper standing on the face that presses the coffee. */
export function declareTamperPart(
  params: AutoMovieArchetypeBarHospitality.ITamperPartParams,
  reference: AutoMovieArchetypeBarHospitality.IReference["tamper"],
  stock: AutoMovieArchetypeBarHospitality.ITamperBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { pieces, grip } = tamperPieces(
    size,
    { ...stock, ...params.build },
    { ...BAR_HOSPITALITY_COLORS.tamper, ...params.colors },
  );
  return declareObjectPart({
    kg,
    pieces,
    sites: {
      tamper: grip,
      seat: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: scaled<string>(0.5, size.tamperDiameter) },
        matter: "steel",
      },
    },
  });
}
