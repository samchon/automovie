import type { AutoMovieGeometryPhysicsGjkTypes } from "../../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";

export function unresolvedGjkBound(): AutoMovieGeometryPhysicsGjkTypes.IBound {
  return { lower: -Infinity, upper: Infinity };
}
