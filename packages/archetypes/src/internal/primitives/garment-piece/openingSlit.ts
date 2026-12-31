import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";

/**
 * The slit of a pocket. The straight lip `<id>.upper` is the edge from which the bag hangs,
 * and `<id>.lower`, over which a hand goes in, stays open under the name of the pocket.
 */
export function openingSlit({
  id,
  mouth: [from, to],
  allowance,
  gap,
  when,
}: Omit<AutoMovieArchetypeGarmentPiece.ISlitOpening, "piece">): IAutoMovieGarmentDeclaration.IOpening {
  // Half of the way between the ends, and from there square to it toward the bag.
  const middle = (
    axis: "x" | "y",
  ): IAutoMovieGarmentDeclaration.Coordinate => ({
    at: 0,
    of: [
      { measure: axis, from: { x: 0, y: 0 }, to: from, times: 1 },
      { measure: axis, from, to, times: 1 / 2 },
      axis === "x"
        ? { measure: "y", from: to, to: from, times: gap }
        : { measure: "x", from, to, times: gap },
    ],
  });
  return {
    id,
    ...(when === undefined ? {} : { when }),
    from,
    to,
    legs: [
      { id: `${id}.upper`, allowance },
      {
        id: `${id}.lower`,
        allowance,
        opening: id,
        through: [{ x: middle("x"), y: middle("y") }],
      },
    ],
  };
}
