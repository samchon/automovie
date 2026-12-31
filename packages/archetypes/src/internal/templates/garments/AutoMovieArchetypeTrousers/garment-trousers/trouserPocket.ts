import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { AutoMovieArchetypeTrousers } from "../../../../../templates/garments/AutoMovieArchetypeTrousers";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { pocketMouths } from "../garment-pattern/pocketMouths";

/**
 * The pocket of one quarter between the points of `trouserPockets`: `frontLeftPocket`,
 * `frontRightPocket`, `backLeftPocket` or `backRightPocket`, or null where there is none.
 *
 * A bag is as long as its author states. Else a front bag hangs down to the fork from the
 * middle of its mouth, and a back bag is as long as the seat is below the waistband.
 */
export function trouserPocket(
  { allowance, pockets, mouths }: AutoMovieArchetypeTrousers.IParams<IAutoMovieGarmentDeclaration.Formula>,
  side: "left" | "right",
  face: "front" | "back",
): AutoMovieArchetypeGarmentPiece.IPocket | null {
  const own: boolean | number = pockets[face];
  if (own === false) return null;
  const name: string = side === "left" ? "Left" : "Right";
  const { gap, plies } = pocketMouths(mouths);
  const common = {
    allowance: allowance.seam,
    gap,
    plies,
    stand: GARMENT_STAND.bag.bottoms[face],
  };
  return face === "front"
    ? {
        ...common,
        id: `front${name}Pocket`,
        mouth: ["pocketEnd", "pocketTop"],
        corners: ["pocketBag", "pocketInnerLow", "pocketOuterLow"],
        depth: own === true ? { at: 0, plus: { "pocket.frontDepth": 1 } } : own,
      }
    : {
        ...common,
        id: `back${name}Pocket`,
        mouth: ["pocketOuter", "pocketInner"],
        corners: ["pocketInnerLow", "pocketOuterLow"],
        depth: own === true ? { at: 0, plus: { "pocket.backDepth": 1 } } : own,
      };
}
