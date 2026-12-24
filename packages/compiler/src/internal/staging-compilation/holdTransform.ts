import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { DIRECTIONS } from "./DIRECTIONS";
import { frameFromDirections } from "./frameFromDirections";
import { holdOf } from "./holdOf";

/**
 * The fixed place of the second frame of a relation in its first one, or `null` when the
 * relation leaves a direction free or lets it change over time.
 *
 * @param had The six numbers that the relation had at the moment from which it keeps some,
 *   or `null` when that is not known.
 */
export function holdTransform(
  staging: IAutoMovieResolvedStaging,
  relation: number,
  had: Float64Array | null,
): IAutoMovieRigidTransform | null {
  const hold: AutoMovieResolvedNumbers<IAutoMovieDirections> = holdOf(staging, relation);
  const six: Float64Array = new Float64Array(6);
  for (const [index, name] of DIRECTIONS.entries()) {
    const direction = hold[name];
    if (direction === undefined) continue;
    if (direction.type === "held" && typeof direction.value === "number") six[index] = direction.value;
    else if (direction.type === "kept" && had !== null) six[index] = had[index]!;
    else return null;
  }
  return frameFromDirections(six);
}
