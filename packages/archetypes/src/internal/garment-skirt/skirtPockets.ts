import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";

/**
 * The ends of one quarter's pocket mouth, by the shares of `mouths`:
 * `<side>.pocketTop` on a front, which runs to the side of the hip, and
 * `<side>.pocketOuter` and `<side>.pocketInner` on a back.
 *
 * The front's top stands level with the centre of the waist, below the curve
 * that rises to the side. They read the points of `skirtPoints`.
 *
 * The panel stays whole at each mouth, and no bag hangs behind it.
 */
export function skirtPockets(
  mouths: Trousers.IMouths,
  face: "front" | "back",
  side: "left" | "right",
): readonly Construction[] {
  const across = (times: number): Coordinate => ({
    at: 0,
    of: [{ measure: "x", from: "centre", to: `${side}.waist`, times }],
  });
  if (face === "front")
    return [
      {
        type: "point",
        id: `${side}.pocketTop`,
        x: across(1 - mouths.front.side),
        y: { at: 0, plus: { [`${face}.rise`]: 1 } },
      },
    ];
  const { centre, below, width } = mouths.back;
  const level: Coordinate = {
    at: 0,
    plus: { [`${face}.rise`]: 1 },
    of: [
      {
        measure: "distance",
        from: "centre",
        to: `${side}.waist`,
        times: -below,
      },
    ],
  };
  return [
    {
      type: "point",
      id: `${side}.pocketOuter`,
      x: across(centre + width / 2),
      y: level,
    },
    {
      type: "point",
      id: `${side}.pocketInner`,
      x: across(centre - width / 2),
      y: level,
    },
  ];
}
type Construction = IAutoMovieGarmentDeclaration.Construction;

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;
