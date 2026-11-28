import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicsGjkTypes } from "../AutoMovieEnginePhysicsGjkTypes";
import { physicalShapeGjkImplementation as implementation } from "./physicalShapeGjkImplementation";

/*
 * Closest distance and a witness on the second support-mapped solid. Uses the
 * same simplex reduction as the point/radius query. Original second-solid
 * vertices are retained alongside the simplex for its witness.
 */
export function physicalShapeGjkWitness(
  a: AutoMovieEnginePhysicsGjkTypes.Support,
  b: AutoMovieEnginePhysicsGjkTypes.Support,
  tolerance: number,
): IPhysicalShapeGjkWitnessResult {
  return implementation.physicalShapeGjkWitness(a, b, tolerance);
}

interface IPhysicalShapeGjkWitnessResult {
  distance: number;
  point: IAutoMovieVector3;
}
