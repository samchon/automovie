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
 * @param sign The direction from the centre toward the side.
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the pocket bag of its
 *   chinos beyond the mouth, and its bottom that ends halfway to the side
 */
export function slantedBag(
  prefix: string,
  depth: IAutoMovieGarmentDeclaration.Coordinate,
  sign: 1 | -1,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const of = (
    measure: "x" | "y",
    to: string,
    clearance: number = 0,
  ): IAutoMovieGarmentDeclaration.Coordinate => ({
    at: 0,
    ...(clearance && { plus: { "pocket.clear": clearance } }),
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
      ...(sign === -1
        ? { maximum: of("x", "pocketBag", sign) }
        : { minimum: of("x", "pocketBag", sign) }),
    },
    {
      type: "point",
      id: `${prefix}pocketInnerLow`,
      x: of("x", "pocketBag"),
      y: of("y", "pocketOuterLow"),
    },
  ];
}
