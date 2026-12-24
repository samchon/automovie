import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_BOARD } from "./CART_BOARD";
import { CART_LIMBER } from "./CART_LIMBER";
import { CART_RICKSHAW_FOOTBOARD } from "./CART_RICKSHAW_FOOTBOARD";
import { CART_SHAFT_RADIUS } from "./CART_SHAFT_RADIUS";
import { CART_WAGON } from "./CART_WAGON";
import type { ICartFigures } from "./ICartFigures";

/**
 * The sizes of each part of a drawn carrier where its author states none, metres. They
 * are authored unless a constant names its source. A named kind takes them too and
 * states beside them what it has otherwise.
 */
export const CART_PART_REFERENCE: Readonly<
  Record<
    "wheels" | "front" | "pole" | "shafts" | "stay" | "dash" | "back" | "hood" | "hook",
    ICartFigures
  >
> & {
  readonly bodies: Readonly<Record<AutoMovieArchetypeCart.OpenBody, ICartFigures>>;
} = {
  wheels: {
    wheelWidth: 0.038,
    tyreDepth: 0.01,
    rimDepth: 0.045,
    hubDiameter: 0.14,
    hubLength: 0.15,
    axleDiameter: 0.05,
    spokeDiameter: 0.026,
  },
  front: { poleHitch: 0.1, houndDiameter: 0.04, turnGap: 0.02, bolsterDepth: 0.1 },
  pole: { poleDiameter: 0.08, tongueHeight: CART_WAGON.drop },
  shafts: { shaftDiameter: 2 * CART_SHAFT_RADIUS },
  stay: { stayDiameter: CART_SHAFT_RADIUS },
  bodies: {
    bench: {
      floorBoard: 0.04,
      floorBehind: 0.3,
      hubGap: 0.005,
      seatAhead: 0.15,
      footRoom: CART_RICKSHAW_FOOTBOARD,
      benchDepth: 0.4,
      cushion: 0.05,
      cushionInset: 0.05,
    },
    bed: {
      board: CART_BOARD,
      bedRise: CART_WAGON.bed,
      floorBoard: 0.04,
      bolsterDepth: 0.1,
    },
    chest: {
      board: CART_LIMBER.board,
      chestLength: CART_LIMBER.chest.length,
      chestWidth: CART_LIMBER.chest.width,
      chestDepth: CART_LIMBER.chest.depth,
      frameRear: CART_LIMBER.rear,
      frameWidth: 0.5,
      frameHeight: 0.08,
    },
    platform: { floorBoard: 0.03, siding: 0.02, railDiameter: 0.03 },
  },
  dash: { dashHeight: 0.4, dashDepth: 0.03 },
  back: { backHeight: 0.45, backDepth: 0.05 },
  hood: { hoodRoom: 0.1 },
  hook: {
    pintleHeight: CART_LIMBER.pintle,
    pintleLength: 0.1,
    pintleHook: 0.08,
    pintleDiameter: 0.04,
  },
};
