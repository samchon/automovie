import { slantedBagPoints } from "../garment-pattern/slantedBagPoints";
import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers } from "../../../../../templates/garments/AutoMovieArchetypeTrousers";
import { pocketMouths } from "../garment-pattern/pocketMouths";

/**
 * The mouth of a quarter's pocket, by the shares of `mouths`, and the corners of its bag.
 * They read the points of `trouserPoints`. Whatever a mouth or its bag keeps clear of, it keeps
 * the seam allowance from it, or `mouths.clear` where that is wider.
 *
 * The waistband is cut on here, so the front's mouth starts below it at `pocketTop`. It ends
 * in `pocketEnd` beside the side of the full seat, where the source ends it at a share of the
 * outseam. It keeps clear of the side seam, so that the seam keeps its cloth.
 * While the waist is wide the outline passes the seat at `pocketSide`, for the seat's own point
 * is then only a handle. The bag reaches to `pocketBag`, or up to a dart that stands in the way.
 * A dart that stands farther out still moves the beginning of the mouth, so that the bag keeps
 * that much width between the two.
 *
 * The back's mouth lies between `pocketOuter` and `pocketInner`. The source ends its dart in the
 * middle of the mouth. Here the mouth keeps clear below the tip, so that the dart is
 * sewn on whole cloth.
 *
 * @param depth Length of the bag.
 */
export function trouserPockets(
  params: AutoMovieArchetypeTrousers.IParams<IAutoMovieGarmentDeclaration.Formula>,
  side: "left" | "right",
  face: "front" | "back",
  depth: Coordinate,
): readonly Construction[] {
  const mouths: AutoMovieArchetypeTrousers.IMouths = pocketMouths(params.mouths);
  const clear: Coordinate = { at: 0, plus: { "pocket.clear": 1 } };
  const fit: string = face === "front" ? ".fit" : "";
  const inner: string = `waistIn${fit}`;
  const outer: string = `waistOut${fit}`;
  const dart = params.darts.find(
    ({ quarter }) =>
      quarter === (`${face}${side === "left" ? "Left" : "Right"}` as const),
  );
  const darted: boolean = dart !== undefined;
  const optional: boolean = dart?.optional === true;
  const hasDart: IAutoMovieGarmentDeclaration.IPresence = { figure: `${side}.${face}.intake`, positive: true };
  const noDart: IAutoMovieGarmentDeclaration.IPresence = { figure: `${side}.${face}.intake`, positive: false };
  // A direction from the way the waist runs toward the side.
  const turned = (degrees: number): Coordinate => ({
    at: degrees,
    of: [{ measure: "angle", from: inner, to: outer, times: 1 }],
  });
  const share = (times: IAutoMovieGarmentDeclaration.Amount): Coordinate => ({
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
    const { side: from } = mouths.front;
    // Where both points lie without a dart, and each kept so many clearances outside one.
    const [start, reach] = darted && !optional
      ? (["pocketStart", "pocketReach"] as const)
      : (["pocketTop", "pocketBag"] as const);
    const beside = (id: string, point: string, times: number): Construction => ({
      type: "clamp",
      id,
      point,
      axis: "x",
      minimum: {
        at: 0,
        plus: { "pocket.clear": times },
        of: [
          {
            measure: "x",
            from: { x: 0, y: 0 },
            to: "dartMouthOut.fit",
            times: 1,
          },
        ],
      },
    });
    return [
      {
        type: "toward",
        id: "pocketWaist",
        from: outer,
        to: inner,
        fraction: from,
      },
      ...(optional
        ? [
            { ...shift("pocketTop", "pocketWaist", turned(-90), { at: 0, plus: { "pocket.top": 1 } }), when: noDart },
            { ...shift("pocketStart", "pocketWaist", turned(-90), { at: 0, plus: { "pocket.top": 1 } }), when: hasDart },
          ]
        : [shift(start, "pocketWaist", turned(-90), { at: 0, plus: { "pocket.top": 1 } })]),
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
      { ...shift("pocketEndRaw", "pocketSide", 180, clear), when: wide(true) },
      { ...shift("pocketEndRaw", "side.out", 180, clear), when: wide(false) },
      ...(optional
        ? [
            { ...shift("pocketBag", "pocketTop", turned(180), share("pocket.reach")), when: noDart },
            { ...shift("pocketReach", "pocketStart", turned(180), share("pocket.reach")), when: hasDart },
            { ...beside("pocketTop", "pocketStart", 2), when: hasDart },
            { ...beside("pocketBag", "pocketReach", 1), when: hasDart },
          ]
        : [
            shift(reach, start, turned(180), share("pocket.reach")),
            ...(darted ? [beside("pocketTop", start, 2), beside("pocketBag", reach, 1)] : []),
          ]),
      // Keep the lower outer corner outside the upper mouth corner so an out-of-bounds
      // mouth dropped by `leaveOpenings` never turns its bag into a self-crossing bowtie.
      {
        type: "clamp",
        id: "pocketEnd",
        point: "pocketEndRaw",
        axis: "x",
        minimum: {
          at: 0,
          of: [{ measure: "x", from: { x: 0, y: 0 }, to: "pocketTop", times: 1 }],
        },
      },
      ...slantedBagPoints({
        prefix: "",
        depth,
        sign: 1,
        clear: { at: 0, plus: { "pocket.clear": 1 } },
      }),
    ];
  }
  const { centre, below } = mouths.back;
  return [
    ...(darted && !optional
      ? // The dart ends at the middle of the mouth.
        [shift("pocketCentre", "dartTip", turned(-90), clear)]
      : optional
        ? [
            { ...shift("pocketCentre", "dartTip", turned(-90), clear), when: hasDart },
            {
              type: "toward" as const,
              id: "pocketWaist",
              when: noDart,
              from: inner,
              to: outer,
              fraction: centre,
            },
            { ...shift("pocketCentre", "pocketWaist", turned(-90), share(below)), when: noDart },
          ]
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
    shift("pocketOuter", "pocketCentre", turned(0), share("pocket.half")),
    shift("pocketInner", "pocketCentre", turned(180), share("pocket.half")),
    ...["pocketOuter", "pocketInner"].map((corner) =>
      shift(`${corner}Low`, corner, turned(-90), depth),
    ),
  ];
}
type Construction = IAutoMovieGarmentDeclaration.Construction;

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;
