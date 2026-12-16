import type { AutoMovieCorePhysicsFaceContactTypes } from "@automovie/core";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

/**
 * Derive a pole bound from the already admitted terrain solid.
 *
 * @param id The part ID for a circular solid, which carries no material record.
 * @param solid The same immutable local shape used by the plane readers.
 * @returns The exact collider or a capsule enclosing the flat-ended bar.
 * @throws {RangeError} When no physical part exists for the query.
 */
export function QuadrupedObstacleShape(
  id: string,
  solid: AutoMovieCorePhysicsFaceContactTypes.Shape | undefined,
): IAutoMoviePhysicalShape {
  if (solid === undefined)
    throw new RangeError("A pole query requires a physical part");
  switch (solid.kind) {
    case "box":
    case "sphere":
    case "capsule":
    case "hull":
      return solid;
    case "cylinder":
    case "cone":
      return {
        id,
        material: "footing",
        transform: solid.transform,
        kind: "capsule",
        radius: solid.radius,
        halfLength: solid.height / 2,
      };
  }
}
