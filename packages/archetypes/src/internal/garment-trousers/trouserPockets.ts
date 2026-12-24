import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";
import { CHARLIE_POCKETS } from "../garment-pattern/CHARLIE_POCKETS";

/**
 * The ends of a quarter's pocket mouth, by the lines of `CHARLIE_POCKETS`: for a
 * front `pocketTop`, and for a back `pocketOuter` and `pocketInner`.
 *
 * The waistband is cut on here, so the front's mouth starts below it. It ends
 * in the side of the full seat, which the outline passes, where the source ends
 * it at a share of the outseam. While the waist is wide that place is
 * `pocketSide`, for the seat's own point is then only a handle.
 *
 * They read the points of `trouserPoints`.
 *
 * @todo The quarter stays whole at each mouth, and no bag hangs behind it. The compiler
 *   cuts no slit inside a piece; one opens between these ends, with a bag sewn to
 *   both of its lips.
 */
export function trouserPockets(
  params: Trousers.IParams,
  side: "left" | "right",
  face: "front" | "back",
): readonly Construction[] {
  const fit: string = face === "front" ? ".fit" : "";
  const inner: string = `waistIn${fit}`;
  const outer: string = `waistOut${fit}`;
  // A direction from the way the waist runs toward the side.
  const turned = (degrees: number): Coordinate => ({
    at: degrees,
    of: [{ measure: "angle", from: inner, to: outer, times: 1 }],
  });
  const share = (times: number): Coordinate => ({
    at: 0,
    of: [{ measure: "distance", from: inner, to: outer, times }],
  });
  if (face === "front")
    return [
      {
        type: "toward",
        id: "pocketWaist",
        from: outer,
        to: inner,
        fraction: CHARLIE_POCKETS.front.side,
      },
      {
        type: "shift",
        id: "pocketTop",
        from: "pocketWaist",
        degrees: turned(-90),
        length: params.band,
      },
      {
        type: "cross",
        id: "pocketSide",
        when: { figure: `${side}.front.wide`, positive: true },
        curve: { from: "kneeOut", bend: ["kneeOutHandle", "side.out"], to: outer },
        y: {
          at: 0,
          of: [{ measure: "y", from: { x: 0, y: 0 }, to: "side.out", times: 1 }],
        },
      },
    ];
  const { centre, below, width } = CHARLIE_POCKETS.back;
  // `charlie/src/back.mjs` 65-68: the dart ends in the middle of the mouth.
  const darted: boolean = params.darts.some(
    ({ quarter }) => quarter === (side === "left" ? "backLeft" : "backRight"),
  );
  const middle: string = darted ? "dartTip" : "pocketCentre";
  return [
    ...(darted ? [] : [
      {
        type: "toward",
        id: "pocketWaist",
        from: inner,
        to: outer,
        fraction: centre,
      },
      {
        type: "shift",
        id: "pocketCentre",
        from: "pocketWaist",
        degrees: turned(-90),
        length: share(below),
      },
    ] satisfies readonly Construction[]),
    {
      type: "shift",
      id: "pocketOuter",
      from: middle,
      degrees: turned(0),
      length: share(width / 2),
    },
    {
      type: "shift",
      id: "pocketInner",
      from: middle,
      degrees: turned(180),
      length: share(width / 2),
    },
  ];
}
type Construction = IAutoMovieGarmentDeclaration.Construction;

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;
