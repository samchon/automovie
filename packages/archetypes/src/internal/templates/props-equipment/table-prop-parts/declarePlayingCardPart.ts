import { PLAYING_CARD_REFERENCE } from "./PLAYING_CARD_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePlayingCard } from "../../../../templates/props/AutoMovieArchetypePlayingCard";
import { MEASURE } from "../authored-measures/MEASURE";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { PLAYING_CARD } from "../handheld-accessories/PLAYING_CARD";
import { PLAYING_CARD_COLORS } from "../handheld-accessories/PLAYING_CARD_COLORS";
import { PLAYING_CARD_DRESS } from "../handheld-accessories/PLAYING_CARD_DRESS";
import { PLAYING_CARD_SUITS } from "../handheld-accessories/PLAYING_CARD_SUITS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { printPiece } from "./printPiece";
import { stackSites } from "./stackSites";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** Density of coated card stock, kg/m쨀. With it the reference card has its mass. */
const COATED: number = 1063;

/**
 * One card lying face down with its long edge along `Z`: its printed back up, an ace on
 * its underside.
 */
export function declarePlayingCardPart(
  params: AutoMovieArchetypePlayingCard.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: Readonly<Record<"thickness" | "mass", number>> = PLAYING_CARD_REFERENCE;
  const { size, kg } = ownSizes({ ...PLAYING_CARD, ...reference }, params);
  const { width, length, thickness } = size;
  const middle: Measure = times(0.5, thickness);
  const margin: Measure = times(2, params.border ?? times(0.05, width));
  const pip: Measure = params.pip ?? times(0.35, width);
  const sign = PLAYING_CARD_SUITS[params.suit ?? "hearts"];
  const colors = { ...PLAYING_CARD_COLORS, suit: sign.color, ...params.colors };
  const pinch: IObjectPart.Measure = times(0.5, length);
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        card: boxPiece([width, thickness, length], {
          matter: "paper",
          kgPerM3: COATED,
          color: colors.card,
          at: [0, middle, pinch],
          mount: [0, 0, pinch],
          ...(params.sheet === undefined
            ? {}
            : { yields: { type: "sheet", along: "z", ...params.sheet } }),
        }),
        back: printPiece(
          "top",
          [0, thickness, 0],
          rectangleOutline(less(width, margin), less(length, margin)),
          colors.back,
        ),
        suit: printPiece(
          "underside",
          [0, 0, 0],
          sign.outline.map(([across, up]) => ({ x: times(across, pip), y: times(up, pip) })),
          colors.suit,
        ),
      },
      PLAYING_CARD_DRESS,
    ),
    ports: { top: { at: [0, thickness, 0] } },
    sites: stackSites(thickness, { type: "rectangle", width, depth: length }, {
      ...bodyGrip([0, middle, pinch], "x+z", width, middle, {}),
      matter: "paper",
    }),
  });
}
