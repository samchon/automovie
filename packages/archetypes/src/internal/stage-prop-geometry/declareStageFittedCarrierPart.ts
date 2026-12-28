import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { STAGE_FITTED_CARRIER_COLORS } from "./STAGE_FITTED_CARRIER_COLORS";
import { STAGE_FITTED_CARRIER_REFERENCE } from "./STAGE_FITTED_CARRIER_REFERENCE";
import { STAGE_LONGSWORD_SHARES } from "./STAGE_LONGSWORD_SHARES";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A hollow fitted carrier for a padded two-handed sword, standing on its closed base along `+Y`. */
export function declareStageFittedCarrierPart(
  params: AutoMovieArchetypeStageFittedCarrier.IPartParams,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      ...STAGE_FITTED_CARRIER_REFERENCE,
      display: 1.16,
      mass: 0.25,
    },
    params,
    [
      params.gripLength,
      params.guardThickness,
      params.bladeWidth,
      params.bladeThickness,
      params.length,
      params.opening,
      params.openingDepth,
    ],
  );
  const colors = { ...STAGE_FITTED_CARRIER_COLORS, ...params.colors };
  const { display, wall, gap } = size;

  const gripLength: Measure = params.gripLength ?? times(STAGE_LONGSWORD_SHARES.gripLength, display);
  const guardThickness: Measure =
    params.guardThickness ?? times(STAGE_LONGSWORD_SHARES.guardThickness, display);
  const bladeWidth: Measure = params.bladeWidth ?? times(STAGE_LONGSWORD_SHARES.bladeWidth, display);
  const bladeThickness: Measure =
    params.bladeThickness ?? times(STAGE_LONGSWORD_SHARES.bladeThickness, display);
  const length: Measure =
    params.length ?? plus(wall, less(display, plus(gripLength, guardThickness)));
  const opening: Measure = params.opening ?? plus(bladeWidth, times(2, gap));
  const openingDepth: Measure = params.openingDepth ?? plus(bladeThickness, times(2, gap));

  const outerX: Measure = plus(openingDepth, times(2, wall));
  const outerZ: Measure = plus(opening, times(2, wall));
  const channel: Measure = less(length, wall);
  const wallMidY: Measure = plus(wall, times(0.5, channel));
  const sideX: Measure = times(0.5, plus(openingDepth, wall));
  const endZ: Measure = times(0.5, plus(opening, wall));

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        base: boxPiece([outerX, wall, outerZ], {
          matter: "foam",
          color: colors.base,
          at: [0, times(0.5, wall), 0],
        }),
        "left-wall": boxPiece([wall, channel, outerZ], {
          matter: "foam",
          color: colors.sides,
          at: [sideX, wallMidY, 0],
        }),
        "right-wall": boxPiece([wall, channel, outerZ], {
          matter: "foam",
          color: colors.sides,
          at: [times(-1, sideX), wallMidY, 0],
        }),
        "front-wall": boxPiece([openingDepth, channel, wall], {
          matter: "foam",
          color: colors.ends,
          at: [0, wallMidY, endZ],
        }),
        "rear-wall": boxPiece([openingDepth, channel, wall], {
          matter: "foam",
          color: colors.ends,
          at: [0, wallMidY, times(-1, endZ)],
        }),
      },
      FITTING_DETAILS.stageFittedCarrier,
    ),
    sites: {
      mouth: {
        at: [0, length, 0],
        surface: { type: "rectangle", width: openingDepth, depth: opening },
        matter: "foam",
      },
      seated: {
        at: [0, plus(wall, plus(display, gap)), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "foam",
      },
      opening: {
        at: [0, plus(length, plus(display, gap)), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "foam",
      },
      belt: {
        at: [times(-0.5, outerX), less(length, times(0.5, outerZ)), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "point" },
        matter: "foam",
      },
    },
  });
}
