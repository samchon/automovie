import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { JAEGER_POCKET } from "./JAEGER_POCKET";

/**
 * The ends `pocketOuter` and `pocketInner` of the left front's chest pocket, by
 * `designs/jaeger/src/front.mjs` 47-66 of freesewing/freesewing `8a8de5a271`
 * (MIT, Joost De Cock): level with the handle below the armhole's pitch.
 *
 * They read the point `pitchBefore` of `shirtArmhole` and the figure
 * `left.chest.front`.
 */
export function shirtPocket(): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const { centre, width, angle } = JAEGER_POCKET;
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
  ];
}
