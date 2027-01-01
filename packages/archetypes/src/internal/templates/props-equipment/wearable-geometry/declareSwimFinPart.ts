import { SWIM_FIN_PUBLIC_REFERENCE } from "./SWIM_FIN_PUBLIC_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSwimFin } from "../../../../templates/props/AutoMovieArchetypeSwimFin";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { SWIM_FIN_COLORS } from "./SWIM_FIN_COLORS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A full-foot rubber swimming fin standing on `y = 0` with its blade reaching along `+Z`. */
export function declareSwimFinPart(
  params: AutoMovieArchetypeSwimFin.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeSwimFin.REFERENCE = SWIM_FIN_PUBLIC_REFERENCE;
  const { size, kg } = ownSizes(reference, params, [params.roofLength, params.counterHeight]);
  const colors = { ...SWIM_FIN_COLORS, ...params.colors };
  const {
    length,
    width,
    bladeThickness,
    footLength,
    footWidth,
    footHeight,
    wall,
    heelReach,
    ankleReach,
  } = size;

  const roofLength: Measure = params.roofLength ?? times(0.5, footLength);
  const counterHeight: Measure = params.counterHeight ?? times(0.6, footHeight);
  const outerWidth: Measure = plus(footWidth, times(2, wall));
  const outerLength: Measure = plus(footLength, times(2, wall));
  const soleBackZ: Measure = times(-1, plus(heelReach, wall));
  const soleMidZ: Measure = plus(soleBackZ, times(0.5, outerLength));
  const soleFrontZ: Measure = plus(soleBackZ, outerLength);
  const sideX: Measure = times(0.5, plus(footWidth, wall));
  const sideY: Measure = plus(wall, times(0.5, footHeight));
  const roofDepth: Measure = plus(roofLength, wall);

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        sole: boxPiece([outerWidth, wall, outerLength], {
          matter: "rubber",
          color: colors.pocket,
          at: [0, times(0.5, wall), soleMidZ],
        }),
        toe: boxPiece([outerWidth, footHeight, wall], {
          matter: "rubber",
          color: colors.pocket,
          at: [0, sideY, less(soleFrontZ, times(0.5, wall))],
        }),
        counter: boxPiece([outerWidth, counterHeight, wall], {
          matter: "rubber",
          color: colors.pocket,
          at: [0, plus(wall, times(0.5, counterHeight)), plus(soleBackZ, times(0.5, wall))],
        }),
        "left-side": boxPiece([wall, footHeight, footLength], {
          matter: "rubber",
          color: colors.pocket,
          at: [sideX, sideY, soleMidZ],
        }),
        "right-side": boxPiece([wall, footHeight, footLength], {
          matter: "rubber",
          color: colors.pocket,
          at: [times(-1, sideX), sideY, soleMidZ],
        }),
        roof: boxPiece([outerWidth, wall, roofDepth], {
          matter: "rubber",
          color: colors.pocket,
          at: [0, plus(wall, plus(footHeight, times(0.5, wall))), less(soleFrontZ, times(0.5, roofDepth))],
        }),
        blade: boxPiece([width, bladeThickness, length], {
          matter: "rubber",
          color: colors.blade,
          at: [0, times(0.5, bladeThickness), soleFrontZ],
          mount: [0, 0, times(-0.5, length)],
          sites: {
            blade: {
              at: [0, times(0.5, bladeThickness), 0],
              surface: { type: "rectangle", width, depth: length },
              matter: "rubber",
            },
          },
          ...(params.sheet !== undefined
            ? { yields: { type: "sheet", along: "z", ...params.sheet } }
            : {}),
        }),
      },
      FITTING_DETAILS.swimFin,
    ),
    sites: {
      root: {
        at: [0, times(0.5, bladeThickness), soleFrontZ],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width, depth: bladeThickness },
        matter: "rubber",
      },
      wear: {
        at: [0, plus(wall, footHeight), plus(soleBackZ, plus(wall, ankleReach))],
        surface: { type: "point" },
        matter: "rubber",
      },
      mouth: {
        at: [0, sideY, less(less(soleFrontZ, wall), roofLength)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "rectangle", width: footWidth, depth: footHeight },
        matter: "rubber",
      },
    },
  });
}
