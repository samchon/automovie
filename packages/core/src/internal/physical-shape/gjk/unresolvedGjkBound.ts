import type { AutoMovieCorePhysicsGjkTypes } from "../../../physics/collision/AutoMovieCorePhysicsGjkTypes";

export function unresolvedGjkBound(): AutoMovieCorePhysicsGjkTypes.IBound {
  return { lower: -Infinity, upper: Infinity };
}
