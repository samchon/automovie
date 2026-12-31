import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";

/**
 * The mouth of one quarter's pocket and the corners of its bag read the points of
 * `skirtPoints`. A front uses the two figures `pocket.start` and `pocket.bag`.
 * A back uses `pocket.inner`, `pocket.outer` and the signed share `pocket.drop`.
 * The skirt declares only the figures for the selected faces.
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
  depth: number,
  face: "front" | "back",
  side: "left" | "right",
): readonly Construction[] {
  const sign: 1 | -1 = (face === "front") === (side === "left") ? 1 : -1;
  const across = (times: string): Coordinate => ({
    at: 0,
    of: [{ measure: "x", from: "centre", to: `${side}.waist`, times }],
  });
  const read = (measure: "x" | "y", to: string, at: number, clearance: number = 0): Coordinate => ({
    at,
    ...(clearance && { plus: { "pocket.clear": clearance } }),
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
          minimum: read("y", `${id}Hem`, 0, 1),
        },
      ];
    },
  );
  if (face === "front") {
    const level: Coordinate = {
      at: 0,
      plus: { [`${face}.rise`]: 1, "pocket.top": -1 },
    };
    // A place on that level, kept so many clearances outside a dart.
    const beside = (
      id: string,
      x: Coordinate,
      times: number,
    ): readonly Construction[] => {
      const dart: Coordinate = read("x", "dartMouthOut", 0, sign === 1 ? times : -times);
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
      ...beside("pocketTop", across("pocket.start"), 2),
      {
        type: "shift",
        id: `${side}.pocketEndRaw`,
        from: `${side}.seat`,
        degrees: sign === 1 ? 180 : 0,
        length: { at: 0, plus: { "pocket.clear": 1 } },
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
      ...beside("pocketBag", across("pocket.bag"), 1),
      ...AutoMovieArchetypeGarment.slantedBag({
        prefix: `${side}.`,
        depth,
        sign,
        clear: { at: 0, plus: { "pocket.clear": 1 } },
      }),
      ...sewn,
    ];
  }
  // The signed drop multiplies this quarter's finished width.
  const level: Coordinate = {
    at: 0,
    plus: { [`${face}.rise`]: 1 },
    of: [
      {
        measure: "distance",
        from: "centre",
        to: `${side}.waist`,
        times: "pocket.drop",
      },
    ],
  };
  const corners: readonly (readonly [string, string])[] = [
    ["pocketOuter", "pocket.outer"],
    ["pocketInner", "pocket.inner"],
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
        maximum: read("y", "dartTip", 0, -1),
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
