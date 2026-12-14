import type { AutoMovieCorePhysicsGjkTypes } from "../../../physics/AutoMovieCorePhysicsGjkTypes";

export function unresolvedGjkBound(): AutoMovieCorePhysicsGjkTypes.IBound {
  return { lower: -Infinity, upper: Infinity };
}
