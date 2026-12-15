import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { QuadrupedBarrelPart } from "./QuadrupedBarrelPart";

/**
 * Whether the record publishes a barrel of the part.
 *
 * @param barrel The barrel its producer published.
 * @param id Any part's id.
 * @returns True for one of the barrel's own parts, never for an inherited key.
 */
export function publishedQuadrupedBarrel(
  barrel: AutoMovieArchetypeQuadrupedBody.IBarrel,
  id: string,
): id is QuadrupedBarrelPart {
  return Object.hasOwn(barrel, id);
}
