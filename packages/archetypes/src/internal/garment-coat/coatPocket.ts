import type { AutoMovieArchetypeCoat as Coat } from "../../models/garment/AutoMovieArchetypeCoat";
import { CHARLIE_POCKETS } from "../garment-pattern/CHARLIE_POCKETS";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import type { IGarmentPocket } from "../garment-pattern/IGarmentPocket";
import { pocketMouth } from "../garment-pattern/pocketMouth";
import { pocketPart } from "../garment-pattern/pocketPart";

/** The level mouth in one front and the straight bag below it, drawn in the chart of that front. */
export function coatPocket(
  { level, centre, width, depth, gap = CHARLIE_POCKETS.gap, plies = CHARLIE_POCKETS.plies }: Coat.IPocket,
  allowance: number,
  side: "left" | "right",
): { readonly mouth: ReturnType<typeof pocketMouth>; readonly part: IGarmentPart } {
  const inner: number = centre - width / 2;
  const outer: number = centre + width / 2;
  const pocket: IGarmentPocket = {
    id: side === "left" ? "leftPocket" : "rightPocket",
    mouth: [
      { x: outer, y: level },
      { x: inner, y: level },
    ],
    corners: [
      { x: inner, y: level - depth },
      { x: outer, y: level - depth },
    ],
    depth,
    allowance,
    gap,
    plies,
    stand: GARMENT_STAND.bag.bodice,
  };
  return {
    mouth: pocketMouth(pocket),
    part: pocketPart(
      {
        id: `${side}.front`,
        grain: { x: 0, y: 1 },
        mirror: side === "right",
        placement: {
          translation: {
            x: (side === "left" ? 1 : -1) * GARMENT_STAND.middle,
            y: { at: 0, plus: { hemLevel: 1 } },
            z: GARMENT_STAND.bodice.front,
          },
          around: "trunk",
        },
      },
      pocket,
    ),
  };
}
