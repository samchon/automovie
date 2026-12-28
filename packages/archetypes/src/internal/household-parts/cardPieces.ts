import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { cutCorners } from "../object-parts/cutCorners";
import { product } from "../object-parts/product";
import { TABLETOP_SOCIAL_PROPS_COLORS } from "../tabletop-social-props/TABLETOP_SOCIAL_PROPS_COLORS";

type Measure = IObjectPart.Measure;

/** Density of coated playing cards, kilograms per cubic metre, by the mass of the reference card. */
const CARD_STOCK: number = 1085;

/** How far the drawn print stands out of the back, of the card's thickness. It sinks into a card above. */
const PRINT: number = 0.1;

/**
 * A card that lies flat with its long edges along `+Z` and its printed back up.
 *
 * @param size Its sizes with the cut of its corners and the white border of its print, metres.
 * @param number Its number, which the names `card` and `back` end in.
 * @param colors What differs from the authored colors.
 * @param level The height of its underside, metres.
 * @param on The move that carries it.
 */
export function cardPieces(
  size: Readonly<
    Record<"cardWidth" | "cardLength" | "cardThickness" | "corner" | "margin", Measure>
  >,
  number: number,
  colors: AutoMovieArchetypeTabletopSocialProps.IColored["colors"],
  level: Measure = 0,
  on?: string,
): Readonly<Record<string, IObjectPart.IPiece>> {
  const { cardWidth: width, cardLength: length, cardThickness: thickness, corner, margin } = size;
  const painted = { ...TABLETOP_SOCIAL_PROPS_COLORS, ...colors };
  const print: Measure = scaled<string>(PRINT, thickness);
  const plate = (
    inset: Measure,
    from: Measure,
    depth: Measure,
    color: string,
  ): IObjectPart.IPiece => ({
    matter: "paper",
    kgPerM3: CARD_STOCK,
    color,
    at: [0, sum<string>(from, scaled<string>(0.5, depth)), 0],
    turn: OBJECT_TURNS.Y_TO_NEG_Z,
    ...(on !== undefined ? { on } : {}),
    shape: {
      type: "extrusion",
      outer: cutCorners(
        difference<string>(scaled<string>(0.5, width), inset),
        difference<string>(scaled<string>(0.5, length), inset),
        corner,
      ),
      depth,
    },
    volume: product<string>(
      depth,
      difference<string>(
        product<string>(width, length),
        product<string>(2, corner, corner),
      ),
    ),
  });
  return {
    [`card${number}`]: {
      ...plate(0, level, thickness, painted.face),
      drawing: APPARATUS_DRESSES.sheetZ,
    },
    [`back${number}`]: {
      ...plate(margin, sum<string>(level, thickness), print, painted.back),
      drawn: true,
    },
  };
}