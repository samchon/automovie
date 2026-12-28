import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDiveMask } from "../../models/props/equipment/AutoMovieArchetypeDiveMask";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { tilted } from "../object-parts/tilted";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { DIVE_MASK_COLORS } from "./DIVE_MASK_COLORS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A diving mask centred on its lens, `+Z` out of the face and `+Y` up. */
export function declareDiveMaskPart(
  params: AutoMovieArchetypeDiveMask.IPartParams,
  reference: typeof AutoMovieArchetypeDiveMask.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const colors = { ...DIVE_MASK_COLORS, ...params.colors };
  const {
    width,
    height,
    lensDepth,
    skirtDepth,
    skirtThickness,
    strapReach,
    strapHeight,
    strapThickness,
    seatDepth,
    noseReach,
  } = size;

  const halfW: Measure = times(0.5, width);
  const halfH: Measure = times(0.5, height);
  const lensBackZ: Measure = times(-0.5, lensDepth);
  const skirtZ: Measure = less(lensBackZ, times(0.5, skirtDepth));
  const innerH: Measure = less(height, times(2, skirtThickness));
  const topY: Measure = times(0.5, less(height, skirtThickness));
  const sideX: Measure = times(0.5, less(width, skirtThickness));
  const beside: Measure = plus(halfW, times(0.5, strapThickness));
  const strapDepth: Measure = plus(strapReach, times(0.5, strapThickness));

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        lens: boxPiece([width, height, lensDepth], {
          matter: "glass",
          color: colors.lens,
        }),
        "skirt-top": boxPiece([width, skirtThickness, skirtDepth], {
          matter: "rubber",
          color: colors.skirt,
          at: [0, topY, skirtZ],
        }),
        "skirt-bottom": boxPiece([width, skirtThickness, skirtDepth], {
          matter: "rubber",
          color: colors.skirt,
          at: [0, times(-1, topY), skirtZ],
        }),
        "skirt-left": boxPiece([skirtThickness, innerH, skirtDepth], {
          matter: "rubber",
          color: colors.skirt,
          at: [sideX, 0, skirtZ],
        }),
        "skirt-right": boxPiece([skirtThickness, innerH, skirtDepth], {
          matter: "rubber",
          color: colors.skirt,
          at: [times(-1, sideX), 0, skirtZ],
        }),
        strap: {
          shape: {
            type: "path",
            section: {
              width: strapHeight,
              thickness: strapThickness,
              across: { x: 0, y: 0, z: 1 },
            },
            points: [
              {
                center: { x: 0, y: 0 },
                radii: { x: beside, y: strapDepth },
                from: 0,
                to: 180,
                segments: 24,
              },
            ],
          },
          matter: "rubber",
          volume: product<string>(
            Math.PI,
            plus(beside, strapDepth),
            strapHeight,
            strapThickness,
          ),
          color: colors.strap,
          at: [0, 0, skirtZ],
          turn: tilted("x", -90),
          ...(params.matter !== undefined
            ? { yields: { type: "cord", matter: params.matter } }
            : {}),
        },
      },
      FITTING_DETAILS.diveMask,
    ),
    sites: {
      wear: {
        at: [0, 0, less(lensBackZ, seatDepth)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "rubber",
      },
      nose: {
        at: [0, times(-1, halfH), noseReach],
        surface: { type: "point" },
        matter: "rubber",
      },
      leftStrapMount: {
        at: [beside, 0, skirtZ],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "rubber",
      },
      rightStrapMount: {
        at: [times(-1, beside), 0, skirtZ],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "rubber",
      },
    },
  });
}
