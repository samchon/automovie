import { EASEL_REFERENCE } from "./EASEL_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEasel } from "../../../../templates/props/AutoMovieArchetypeEasel";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { EASEL_DRESS } from "../handheld-accessories/EASEL_DRESS";
import { EASEL_COLORS } from "../handheld-accessories/EASEL_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodBetween } from "../object-parts/rodBetween";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Estimated frame of an easel whose author states none, metres. */
const FRAME = { rise: 0.2, bar: 0.03, ledge: 0.06, back: 0.5, depth: 0.02 } as const;

/**
 * An easel with a canvas upright on its ledge, painted toward `-Z`. The third leg hangs from
 * the crossbar, stands behind at `+Z` and folds in against the other two.
 */
export function declareEaselPart(
  params: AutoMovieArchetypeEasel.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeEasel.REFERENCE = EASEL_REFERENCE;
  const colors = { ...EASEL_COLORS, ...params.colors };
  const { size, kg } = ownSizes({ ...FRAME, ...reference }, params, [
    params.canvas,
    params.canvasMass,
  ]);
  const { width, height, centre, rise, bar, ledge, back, depth } = size;
  const half: Measure = times(0.5, bar);
  const behind: Measure = times(0.5, depth);
  const legZ: Measure = plus(behind, half);
  const top: Measure = plus(centre, times(0.5, height), rise);
  const bottom: Measure = less(centre, times(0.5, height));
  const pivot: IObjectPart.Point = [0, less(top, half), legZ];
  const heel: IObjectPart.Point = [0, half, back];
  const wood = { matter: "wood", color: colors.wood } as const;
  const leg = (sign: 1 | -1): IObjectPart.IPiece =>
    boxPiece([bar, top, bar], { ...wood, at: [times(scaled<never>(0.5, sign), width), times(0.5, top), legZ] });
  const foot = (x: Measure, z: Measure): IObjectPart.ISite => ({
    at: [x, 0, z],
    turn: OBJECT_TURNS.Y_TO_NEG_Y,
    surface: { type: "point" },
    matter: "wood",
  });
  const own: boolean = params.canvas === undefined;
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        "leg-1": leg(-1),
        leg1: leg(1),
        crossbar: boxPiece([less(width, bar), bar, bar], { ...wood, at: pivot }),
        legBack: rodBetween(half, heel, pivot, { ...wood, on: "fold" }),
        heel: ballPiece(half, { ...wood, at: heel, on: "fold" }),
        // The ledge meets the back of the canvas, which stands on it.
        ledge: boxPiece([plus(width, times(2, bar)), bar, ledge], {
          ...wood,
          at: [0, less(bottom, half), less(behind, times(0.5, ledge))],
        }),
        ...(own
          ? {
              canvas: boxPiece([width, height, depth], {
                matter: "fabric",
                color: colors.canvas,
                kg: params.canvasMass ?? 0.6,
                at: [0, centre, 0],
              }),
            }
          : {}),
      },
      EASEL_DRESS,
    ),
    components:
      params.canvas === undefined
        ? {}
        : { canvas: { part: params.canvas, at: [0, bottom, 0], sites: { canvas: "canvas" } } },
    moves: {
      // The third leg turns until it lies behind the other two.
      fold: {
        type: "hinge",
        range: [0, 90],
        stop: {
          point: heel,
          plane: { at: [0, 0, plus(legZ, bar)], turn: OBJECT_TURNS.Y_TO_POS_Z },
        },
        at: pivot,
        turn: OBJECT_TURNS.Y_TO_POS_X,
      },
    },
    sites: {
      ...(own
        ? {
            canvas: {
              at: [0, centre, times(-1, behind)],
              turn: OBJECT_TURNS.Y_TO_NEG_Z,
              surface: { type: "rectangle", width, depth: height },
              matter: "fabric",
            },
          }
        : {}),
      leftFoot: foot(times(0.5, width), legZ),
      rightFoot: foot(times(-0.5, width), legZ),
      backFoot: { ...foot(0, back), on: "fold" },
    },
  });
}
