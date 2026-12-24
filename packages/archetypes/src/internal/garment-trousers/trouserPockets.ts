import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";
import { pocketMouths } from "../garment-pattern/pocketMouths";
import { slantedBag } from "../garment-pattern/slantedBag";

/**
 * The mouth of a quarter's pocket, by the shares of `mouths`, and the corners of its bag.
 * They read the points of `trouserPoints`.
 *
 * The waistband is cut on here, so the front's mouth starts below it at `pocketTop`. It ends
 * in `pocketEnd` beside the side of the full seat, where the source ends it at a share of the
 * outseam. It keeps one allowance before the side seam, so that the seam keeps its cloth.
 * While the waist is wide the outline passes the seat at `pocketSide`, for the seat's own point
 * is then only a handle. The bag reaches to `pocketBag`, or up to a dart that stands in the way.
 *
 * The back's mouth lies between `pocketOuter` and `pocketInner`. The source ends its dart in the
 * middle of the mouth. Here the mouth keeps one allowance below the tip, so that the dart is
 * sewn on whole cloth.
 *
 * @param depth Length of the bag.
 */
export function trouserPockets(
  params: Trousers.IParams,
  side: "left" | "right",
  face: "front" | "back",
  depth: number,
): readonly Construction[] {
  const mouths: Trousers.IMouths = pocketMouths(params.mouths);
  const { seam } = params.allowance;
  const fit: string = face === "front" ? ".fit" : "";
  const inner: string = `waistIn${fit}`;
  const outer: string = `waistOut${fit}`;
  const darted: boolean = params.darts.some(
    ({ quarter }) =>
      quarter === (`${face}${side === "left" ? "Left" : "Right"}` as const),
  );
  // A direction from the way the waist runs toward the side.
  const turned = (degrees: number): Coordinate => ({
    at: degrees,
    of: [{ measure: "angle", from: inner, to: outer, times: 1 }],
  });
  const share = (times: number): Coordinate => ({
    at: 0,
    of: [{ measure: "distance", from: inner, to: outer, times }],
  });
  const shift = (
    id: string, from: string, degrees: Coordinate, length: Coordinate,
  ): Construction => ({ type: "shift", id, from, degrees, length });
  if (face === "front") {
    const wide = (positive: boolean): IAutoMovieGarmentDeclaration.IPresence => ({
      figure: `${side}.front.wide`,
      positive,
    });
    const { side: from, bag } = mouths.front;
    const reach: string = darted ? "pocketReach" : "pocketBag";
    return [
      {
        type: "toward",
        id: "pocketWaist",
        from: outer,
        to: inner,
        fraction: from,
      },
      shift("pocketTop", "pocketWaist", turned(-90), params.band),
      {
        type: "cross",
        id: "pocketSide",
        when: wide(true),
        curve: { from: "kneeOut", bend: ["kneeOutHandle", "side.out"], to: outer },
        y: {
          at: 0,
          of: [{ measure: "y", from: { x: 0, y: 0 }, to: "side.out", times: 1 }],
        },
      },
      { ...shift("pocketEnd", "pocketSide", 180, seam), when: wide(true) },
      { ...shift("pocketEnd", "side.out", 180, seam), when: wide(false) },
      shift(reach, "pocketTop", turned(180), share((1 - from) * bag)),
      ...(darted
        ? [
            {
              type: "clamp" as const,
              id: "pocketBag",
              point: reach,
              axis: "x" as const,
              minimum: {
                at: seam,
                of: [{ measure: "x" as const, from: { x: 0, y: 0 }, to: "dartMouthOut.fit", times: 1 }],
              },
            },
          ]
        : []),
      ...slantedBag("", depth),
    ];
  }
  const { centre, below, width } = mouths.back;
  return [
    ...(darted
      ? // `charlie/src/back.mjs` 65-68: the dart ends at the middle of the mouth.
        [shift("pocketCentre", "dartTip", turned(-90), seam)]
      : [
          {
            type: "toward" as const,
            id: "pocketWaist",
            from: inner,
            to: outer,
            fraction: centre,
          },
          shift("pocketCentre", "pocketWaist", turned(-90), share(below)),
        ]),
    shift("pocketOuter", "pocketCentre", turned(0), share(width / 2)),
    shift("pocketInner", "pocketCentre", turned(180), share(width / 2)),
    ...["pocketOuter", "pocketInner"].map((corner) =>
      shift(`${corner}Low`, corner, turned(-90), depth),
    ),
  ];
}
type Construction = IAutoMovieGarmentDeclaration.Construction;

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;
