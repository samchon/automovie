import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../models/garment/AutoMovieArchetypeSkirt";
import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";
import { slantedBag } from "../garment-pattern/slantedBag";

/**
 * The mouth of one quarter's pocket, by the shares of `mouths`, and the corners of its bag.
 * They read the points of `skirtPoints`.
 *
 * Whatever a mouth or its bag keeps clear of, it keeps the seam allowance from it, or
 * `mouths.clear` where that is wider.
 *
 * A front's mouth runs from `<side>.pocketTop`, that far below the centre of the waist,
 * to `<side>.pocketEnd`, before the side seam at the hip, so that the seam keeps
 * its cloth. Its bag reaches to `<side>.pocketBag`, or up to a dart that stands in the way.
 * A dart that stands farther out still moves the beginning of the mouth, so that the bag keeps
 * that much width between the two.
 *
 * A back's level mouth lies between `<side>.pocketOuter` and `<side>.pocketInner`,
 * clear of the tip of the dart above it.
 *
 * Both lower corners `<side>.pocketInnerLow` and `<side>.pocketOuterLow` of a bag are sewn at
 * `<side>.pocketInnerSewn` and `<side>.pocketOuterSewn`, right there or clear above the
 * hem where the bag would reach farther down.
 */
export function skirtPockets(
  { allowances: { seam, waist } }: Pick<Skirt.IBlockDraft, "allowances">,
  mouths: Trousers.IMouths,
  depth: number,
  face: "front" | "back",
  side: "left" | "right",
): readonly Construction[] {
  const sign: 1 | -1 = (face === "front") === (side === "left") ? 1 : -1;
  const clear: number = Math.max(seam, mouths.clear);
  const across = (times: number): Coordinate => ({
    at: 0,
    of: [{ measure: "x", from: "centre", to: `${side}.waist`, times }],
  });
  const read = (measure: "x" | "y", to: string, at: number): Coordinate => ({
    at,
    of: [{ measure, from: { x: 0, y: 0 }, to: `${side}.${to}`, times: 1 }],
  });
  const darted = (positive: boolean): IAutoMovieGarmentDeclaration.IPresence => ({
    figure: `${face}.${side}.intake`,
    positive,
  });
  const sewn: readonly Construction[] = ["pocketInner", "pocketOuter"].flatMap(
    (id): Construction[] => {
      const corner: string = `${side}.${id}Low`;
      return [
        {
          type: "meet",
          id: `${side}.${id}Hem`,
          a: ["left.hem", "right.hem"],
          b: [
            corner,
            { x: read("x", `${id}Low`, 0), y: read("y", `${id}Low`, -1) },
          ],
        },
        {
          type: "clamp",
          id: `${side}.${id}Sewn`,
          point: corner,
          axis: "y",
          minimum: read("y", `${id}Hem`, clear),
        },
      ];
    },
  );
  if (face === "front") {
    const { side: from, bag } = mouths.front;
    const level: Coordinate = {
      at: -Math.max(waist, mouths.clear),
      plus: { [`${face}.rise`]: 1 },
    };
    // A place on that level, kept so many clearances outside a dart.
    const beside = (
      id: string,
      x: Coordinate,
      times: number,
    ): readonly Construction[] => {
      const dart: Coordinate = read("x", "dartMouthOut", sign * times * clear);
      return [
        { type: "point", id: `${side}.${id}`, when: darted(false), x, y: level },
        {
          type: "clamp",
          id: `${side}.${id}`,
          when: darted(true),
          point: { x, y: level },
          axis: "x",
          ...(sign === 1 ? { minimum: dart } : { maximum: dart }),
        },
      ];
    };
    return [
      ...beside("pocketTop", across(1 - from), 2),
      {
        type: "shift",
        id: `${side}.pocketEndRaw`,
        from: `${side}.seat`,
        degrees: sign === 1 ? 180 : 0,
        length: clear,
      },
      // Keep the lower outer corner outside the upper mouth corner so an out-of-bounds
      // mouth dropped by `leaveOpenings` never turns its bag into a self-crossing bowtie.
      {
        type: "clamp",
        id: `${side}.pocketEnd`,
        point: `${side}.pocketEndRaw`,
        axis: "x",
        ...(sign === 1
          ? { minimum: read("x", "pocketTop", 0) }
          : { maximum: read("x", "pocketTop", 0) }),
      },
      ...beside("pocketBag", across((1 - from) * (1 - bag)), 1),
      ...slantedBag(`${side}.`, depth, sign * clear),
      ...sewn,
    ];
  }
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
  const corners: readonly (readonly [string, number])[] = [
    ["pocketOuter", centre + width / 2],
    ["pocketInner", centre - width / 2],
  ];
  return [...corners.flatMap(([id, share]): Construction[] => {
    const place = { x: across(share), y: level };
    return [
      { type: "point", id: `${side}.${id}`, when: darted(false), ...place },
      {
        type: "clamp",
        id: `${side}.${id}`,
        when: darted(true),
        point: place,
        axis: "y",
        maximum: read("y", "dartTip", -clear),
      },
      {
        type: "shift",
        id: `${side}.${id}Low`,
        from: `${side}.${id}`,
        degrees: -90,
        length: depth,
      },
    ];
  }), ...sewn];
}
type Construction = IAutoMovieGarmentDeclaration.Construction;

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;
