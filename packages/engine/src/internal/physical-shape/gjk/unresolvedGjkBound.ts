import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";

export function unresolvedGjkBound(): AutoMovieEnginePhysicsGjkTypes.IBound {
  return { lower: -Infinity, upper: Infinity };
}
