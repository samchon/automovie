import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCoat } from "../../models/garment/AutoMovieArchetypeCoat";
import { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";
import { CHARLIE_POCKETS } from "../garment-pattern/CHARLIE_POCKETS";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";

/** The level mouth in one front and the straight bag below it, drawn in the chart of that front. */
export function coatPocket(
  { level, centre, depth, gap = CHARLIE_POCKETS.gap, plies = CHARLIE_POCKETS.plies }: AutoMovieArchetypeCoat.IPocket,
  allowance: number,
  side: "left" | "right",
): {
  readonly mouth: IAutoMovieGarmentDeclaration.IOpening;
  readonly part: ReturnType<typeof AutoMovieArchetypeGarment.pocket>;
} {
  const inner = { at: centre, plus: { "pocket.width": -0.5 } };
  const outer = { at: centre, plus: { "pocket.width": 0.5 } };
  const pocket: AutoMovieArchetypeGarment.IPocket = {
    id: side === "left" ? "leftPocket" : "rightPocket",
    mouth: [
      { x: outer, y: level },
      { x: inner, y: level },
    ],
    corners: [
      { x: inner, y: { at: level, plus: { "pocket.depth": -1 } } },
      { x: outer, y: { at: level, plus: { "pocket.depth": -1 } } },
    ],
    depth,
    allowance,
    gap,
    plies,
    stand: GARMENT_STAND.bag.bodice,
  };
  return {
    mouth: AutoMovieArchetypeGarment.mouth(pocket),
    part: AutoMovieArchetypeGarment.pocket({
      panel: {
        id: `${side}.front`,
        grain: { x: 0, y: 1 },
        mirror: side === "right",
        placement: {
          translation: {
            x: side === "left" ? GARMENT_STAND.middle : -GARMENT_STAND.middle,
            y: { at: 0, plus: { hemLevel: 1 } },
            z: GARMENT_STAND.bodice.front,
          },
          around: "trunk",
        },
      },
      pocket,
    }),
  };
}
