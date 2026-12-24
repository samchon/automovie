import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { chestPocket } from "./chestPocket";

/**
 * The corners of the left front's chest pocket: `pocketOuter` and `pocketInner`
 * at its mouth, level with the handle below the armhole's pitch, and
 * `pocketOuterLow` and `pocketInnerLow` square below them.
 *
 * They read the point `pitchBefore` of `shirtArmhole` and the figure
 * `left.chest.front`.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/jaeger/src/front.mjs`
 *   47-66: the pocket's place, width and level.
 */
export function shirtPocket(
  params: Pick<Shirt.IParams, "depth" | "breastPocket">,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const { centre, width, angle, depth } = chestPocket(params);
  const half: IAutoMovieGarmentDeclaration.Coordinate = {
    at: 0,
    plus: { "left.chest.front": width / 2 },
  };
  return [
    {
      type: "point",
      id: "pocketCentre",
      x: { at: 0, plus: { "left.chest.front": centre } },
      y: {
        at: 0,
        of: [
          { measure: "y", from: { x: 0, y: 0 }, to: "pitchBefore", times: 1 },
        ],
      },
    },
    {
      type: "shift",
      id: "pocketOuter",
      from: "pocketCentre",
      degrees: angle,
      length: half,
    },
    {
      type: "shift",
      id: "pocketInner",
      from: "pocketCentre",
      degrees: 180 + angle,
      length: half,
    },
    ...["pocketOuter", "pocketInner"].map(
      (corner): IAutoMovieGarmentDeclaration.Construction => ({
        type: "shift",
        id: `${corner}Low`,
        from: corner,
        degrees: angle - 90,
        length: params.depth * depth,
      }),
    ),
  ];
}
