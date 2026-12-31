import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeClipboard } from "../../../../templates/props/AutoMovieArchetypeClipboard";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { outlineForm } from "../detail-forms/outlineForm";
import { CLIPBOARD_CLIP } from "../handheld-accessories/CLIPBOARD_CLIP";
import { CLIPBOARD_DRESS } from "../handheld-accessories/CLIPBOARD_DRESS";
import { STATIONERY_DRAW_MODELS } from "../handheld-accessories/STATIONERY_DRAW_MODELS";
import { CLIPBOARD_COLORS } from "../handheld-accessories/CLIPBOARD_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { cutPiece } from "./cutPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** The clip's own `+X` toward the far edge at `-Z` and its own `+Z` across the board. */
const TO_FAR_EDGE: IObjectPart.Turn = [0, Math.SQRT1_2, 0, Math.SQRT1_2];

/** Density of the covered board, kg/m쨀. With it the `56055` has its published mass. */
const COVERED: number = 533;

/** Radius of the bead that the sheet is rolled into at its tail, in its own thicknesses. */
const BEAD: number = 1.2;

/**
 * A level clipboard with its near edge at `+Z`. Its sheet steel clip turns between two cheeks
 * at the far edge until its tail lies on the board.
 */
export function declareClipboardPart(
  params: AutoMovieArchetypeClipboard.IPartParams = {},
): IAutoMoviePartAssembly {
  const colors = { ...CLIPBOARD_COLORS, ...params.colors };
  const { size, kg } = ownSizes(
    { ...CLIPBOARD_CLIP, clipKick: 0, ...STATIONERY_DRAW_MODELS.clipboard[params.model ?? "56055"] },
    params,
  );
  const { width, length, thickness, clipWidth, clipLength, clipRise, clipTail, clipThickness } =
    size;
  // The tail rises over the hinge by a third of its length where its author states nothing else.
  const kick: Measure = params.clipKick ?? times(quotient<never>(1, 3), clipTail);
  const top: Measure = plus(clipRise, kick);
  const jaw: Measure = times(-1, clipLength);
  const bead: Measure = times(BEAD, clipThickness);
  const hingeZ: Measure = less(clipTail, times(0.5, length));
  const steel = { matter: "steel", color: colors.clip } as const;
  const cheek = (sign: 1 | -1): IObjectPart.IPiece =>
    boxPiece([clipThickness, plus(clipRise, clipThickness), clipTail], {
      ...steel,
      at: [
        times(scaled<never>(0.5, sign), plus(clipWidth, clipThickness)),
        plus(thickness, times(0.5, plus(clipRise, clipThickness))),
        hingeZ,
      ],
    });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        board: boxPiece([width, thickness, length], {
          matter: "paper",
          color: colors.board,
          kgPerM3: COVERED,
          at: [0, times(0.5, thickness), 0],
        }),
        clip: {
          ...cutPiece(
            [
              { x: jaw, y: 0 },
              { x: 0, y: clipRise },
              { x: less(clipTail, bead), y: top },
              { x: clipTail, y: plus(top, bead) },
              { x: less(clipTail, bead), y: plus(top, times(2, bead)) },
              { x: less(clipTail, times(2, bead)), y: plus(top, clipThickness) },
              { x: 0, y: plus(clipRise, clipThickness) },
              { x: jaw, y: clipThickness },
            ],
            clipWidth,
            { ...steel, at: [0, thickness, hingeZ], turn: TO_FAR_EDGE, on: "clip" },
          ),
          drawing: outlineForm(
            [
              { x: jaw, y: 0 },
              { x: 0, y: clipRise },
              {
                center: { x: less(clipTail, bead), y: plus(top, bead) },
                radii: { x: bead, y: bead },
                from: -90,
                to: 150,
              },
              { x: 0, y: plus(clipRise, clipThickness) },
              { x: jaw, y: clipThickness },
            ],
            clipWidth,
            [
              [0, 1],
              [1, 1],
            ],
          ),
        },
        cheekLeft: cheek(1),
        cheekRight: cheek(-1),
      },
      CLIPBOARD_DRESS,
    ),
    moves: {
      // The tail goes down until its lower edge lies on the board.
      clip: {
        type: "hinge",
        range: [0, 180],
        stop: {
          point: [0, plus(thickness, top), less(hingeZ, clipTail)],
          plane: { at: [0, thickness, 0] },
        },
        at: [0, plus(thickness, clipRise), hingeZ],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
    },
    sites: {
      grip: bodyGrip(
        [0, times(0.5, thickness), times(0.5, length)],
        "x+z",
        width,
        times(0.5, thickness),
        { matter: "paper" },
      ),
      face: {
        at: [0, thickness, 0],
        surface: { type: "rectangle", width, depth: length },
        matter: "paper",
      },
      clipLever: {
        ...steel,
        on: "clip",
        at: [0, plus(thickness, top, clipThickness), times(-0.5, length)],
        surface: { type: "span", length: clipWidth, radius: times(0.5, clipThickness) },
      },
      clipJaw: {
        ...steel,
        on: "clip",
        at: [0, thickness, plus(hingeZ, clipLength)],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "span", length: clipWidth, radius: times(0.5, clipThickness) },
      },
    },
  });
}
