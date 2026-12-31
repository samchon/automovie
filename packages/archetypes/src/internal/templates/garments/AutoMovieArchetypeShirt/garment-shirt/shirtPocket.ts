import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { chestPocket } from "./chestPocket";

/**
 * The corners of the left front's chest pocket: `pocketOuter` and `pocketInner`
 * at its mouth, level with the handle below the armhole's pitch, and
 * `pocketOuterLow` and `pocketInnerLow` square below them.
 *
 * They read the point `pitchBefore` of `shirtArmhole` and the figure
 * `left.chest.front`.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the place, the width
 *   and the level of its jacket's pocket
 */
export function shirtPocket(
  params: Pick<AutoMovieArchetypeShirt.IParams<IAutoMovieGarmentDeclaration.Formula>, "breastPocket">,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const { centre, angle } = chestPocket(params);
  const half: IAutoMovieGarmentDeclaration.Coordinate = {
    at: 0,
    plus: { "pocket.width": 0.5 },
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
      degrees: { at: 180, plus: { "pocket.angle": 1 } },
      length: half,
    },
    ...["pocketOuter", "pocketInner"].map(
      (corner): IAutoMovieGarmentDeclaration.Construction => ({
        type: "shift",
        id: `${corner}Low`,
        from: corner,
        degrees: { at: -90, plus: { "pocket.angle": 1 } },
        length: { at: 0, plus: { "pocket.depth": 1 } },
      }),
    ),
  ];
}
