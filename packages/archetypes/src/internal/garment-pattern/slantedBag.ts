import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/**
 * The lower corners of the bag of a slanted mouth, `pocketInnerLow` and `pocketOuterLow`. It
 * is as long as stated below the middle of the mouth, hangs down along the chart's `Y` and
 * narrows below the mouth to stay clear of the side seam.
 *
 * They read the mouth's ends `pocketTop` and `pocketEnd` and the corner `pocketBag`, up to
 * which the bag reaches toward the centre. The bag keeps at least the stated width below too.
 *
 * @param prefix What the names of all these points begin with.
 * @param width The least width of the bag, positive where the side lies toward `+X`.
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/charlie/src/front.mjs`,
 *   "Construct pocket bag": the bag beyond the mouth and its bottom that ends halfway to the side.
 */
export function slantedBag(
  prefix: string,
  depth: number,
  width: number,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const of = (measure: "x" | "y", to: string, at: number = 0): IAutoMovieGarmentDeclaration.Coordinate => ({
    at,
    of: [{ measure, from: { x: 0, y: 0 }, to: `${prefix}${to}`, times: 1 }],
  });
  return [
    {
      type: "toward",
      id: `${prefix}pocketMiddle`,
      from: `${prefix}pocketEnd`,
      to: `${prefix}pocketTop`,
      fraction: 1 / 2,
    },
    {
      type: "shift",
      id: `${prefix}pocketBottom`,
      from: `${prefix}pocketMiddle`,
      degrees: -90,
      length: depth,
    },
    {
      type: "clamp",
      id: `${prefix}pocketOuterLow`,
      point: `${prefix}pocketBottom`,
      axis: "x",
      ...(width < 0
        ? { maximum: of("x", "pocketBag", width) }
        : { minimum: of("x", "pocketBag", width) }),
    },
    {
      type: "point",
      id: `${prefix}pocketInnerLow`,
      x: of("x", "pocketBag"),
      y: of("y", "pocketOuterLow"),
    },
  ];
}
