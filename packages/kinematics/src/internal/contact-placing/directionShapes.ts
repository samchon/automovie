import type { IAutoMovieStagingAddress } from "@automovie/interface";

import type { IPlaceShape } from "./IPlaceShape";
import type { RelationDirection } from "./RelationDirection";

/**
 * The lines by which a relation limits one level direction itself, or `null` when it does so
 * by a value that changes or that another moment gives.
 *
 * @param x Share of the direction along `+X` of the ground, 1 or 0.
 */
export function directionShapes(direction: RelationDirection, x: 0 | 1, statement: IAutoMovieStagingAddress): readonly IPlaceShape[] | null {
  if (direction.type === "rested" || direction.type === "open") return [];
  if (direction.type === "kept") return null;
  const [least, most] = direction.type === "held" ? [direction.value, direction.value] : [direction.least, direction.most];
  if (typeof least === "object" || typeof most === "object") return null;
  const edge = (sign: 1 | -1, size: number): IPlaceShape => ({
    type: "edge", x: sign * x, z: sign * (1 - x), size: sign * size, by: { type: "statement", statement },
  });
  return [...(least === undefined ? [] : [edge(-1, least)]), ...(most === undefined ? [] : [edge(1, most)])];
}
