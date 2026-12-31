import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCoin } from "../../../../../templates/props/AutoMovieArchetypeCoin";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { COIN_COLORS } from "../coin/COIN_COLORS";
import { COIN_DRESS } from "../coin/COIN_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** A coin lying flat, its struck rim standing a little above both faces. */
export function declareCoinPart(
  params: AutoMovieArchetypeCoin.IPartParams,
  reference: Readonly<Record<AutoMovieArchetypeCoin.Dimension, number>>,
  { face, relief, edge }: AutoMovieArchetypeCoin.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { diameter, thickness } = size;
  const colors = { ...COIN_COLORS, ...params.colors };
  const radius: Measure = times(0.5, diameter);
  const field: Measure = times(scaled<never>(0.5, face), diameter);
  const lip: Measure = times(scaled<never>(0.5, difference<never>(1, edge.inset)), diameter);
  // Coins are struck from alloys of copper, about as heavy as brass.
  const struck = { matter: "steel", kgPerM3: MATERIAL_DENSITIES.brass } as const;
  const low: Measure = times(relief, thickness);
  const high: Measure = less(thickness, low);
  const flat = { type: "round", radius: field } as const;
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        rim: turnedPiece(
          [
            { y: 0, radius: lip, bore: field },
            { y: times(edge.height, thickness), radius, bore: field },
            { y: times(difference<never>(1, edge.height), thickness), radius, bore: field },
            { y: thickness, radius: lip, bore: field },
          ],
          { ...struck, color: colors.rim },
        ),
        face: turnedPiece(
          [
            { y: low, radius: field },
            { y: high, radius: field },
          ],
          { ...struck, color: colors.face },
        ),
      },
      COIN_DRESS,
    ),
    ports: { top: { at: [0, thickness, 0] } },
    sites: {
      edge: bodyGrip([0, times(0.5, thickness), 0], "y+z", thickness, radius, { matter: "steel" }),
      faceObverse: { at: [0, high, 0], surface: flat, matter: "steel" },
      faceReverse: {
        at: [0, low, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: flat,
        matter: "steel",
      },
    },
  });
}
