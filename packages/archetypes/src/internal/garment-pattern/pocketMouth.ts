import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { IGarmentPocket } from "./IGarmentPocket";

/**
 * Width of the slit in the middle, of its length. An estimate: a cut has no width, but both
 * lips need places of their own. It shows as a gap of 3 mm in a mouth of 15 cm while the
 * cloth lies flat.
 */
const GAP: number = 0.02;

/**
 * The slit of a pocket. The straight lip `<id>.upper` is the edge from which the bag hangs,
 * and `<id>.lower`, over which a hand goes in, stays open under the name of the pocket.
 */
export function pocketMouth(
  { id, mouth: [from, to], allowance }: IGarmentPocket,
): IAutoMovieGarmentDeclaration.IOpening {
  // Half of the way between the ends, and from there square to it toward the bag.
  const middle = (
    axis: "x" | "y", other: "x" | "y", aside: number,
  ): IAutoMovieGarmentDeclaration.Coordinate => ({
    at: 0,
    of: [
      { measure: axis, from: { x: 0, y: 0 }, to: from, times: 1 },
      { measure: axis, from, to, times: 1 / 2 },
      { measure: other, from, to, times: aside },
    ],
  });
  return {
    id,
    from,
    to,
    legs: [
      { id: `${id}.upper`, allowance },
      {
        id: `${id}.lower`,
        allowance,
        opening: id,
        through: [{ x: middle("x", "y", -GAP), y: middle("y", "x", GAP) }],
      },
    ],
  };
}
