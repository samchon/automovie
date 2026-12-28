import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { RITUAL_PROPS_COLORS } from "../ritual-props/RITUAL_PROPS_COLORS";

type Measure = IObjectPart.Measure;

/** Density of the dry scented paste, a loose powder, kilograms per cubic metre. Estimated. */
const PASTE: number = 330;

/** A stick of incense along `+Y` from its bare end to its ember. */
export function declareIncenseStickPart(
  params: AutoMovieArchetypeRitualProps.IIncenseStickPartParams,
  reference: (typeof AutoMovieArchetypeRitualProps.REFERENCE)["incenseStick"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const colors = { ...RITUAL_PROPS_COLORS, ...params.colors };
  const { length, bareLength: bare, coatedDiameter } = size;
  const core: Measure = scaled<string>(0.5, size.coreDiameter);
  const coated: Measure = scaled<string>(0.5, coatedDiameter);
  // The burnt end tapers over the length of its own thickness.
  const top: Measure = sum<string>(length, coatedDiameter);
  const paste = { matter: "wood", kgPerM3: PASTE } as const;
  return declareObjectPart({
    kg,
    pieces: {
      core: rodPiece(core, length, {
        matter: "wood",
        color: colors.splint,
        at: [0, scaled<string>(0.5, length), 0],
        drawing: ROUND_DRESSES.bar,
      }),
      coating: rodPiece(coated, difference<string>(length, bare), {
        ...paste,
        color: colors.coating,
        bore: core,
        at: [0, scaled<string>(0.5, sum<string>(bare, length)), 0],
        drawing: ROUND_DRESSES.easedRing,
      }),
      ember: turnedPiece(
        [
          { y: length, radius: coated },
          { y: top, radius: core },
        ],
        { ...paste, color: colors.ember },
      ),
    },
    sites: {
      grip: bodyGrip([0, scaled<string>(0.5, bare), 0], "y-z", bare, core, { matter: "wood" }),
      tip: { at: [0, top, 0], surface: { type: "point" }, matter: "wood" },
    },
  });
}
