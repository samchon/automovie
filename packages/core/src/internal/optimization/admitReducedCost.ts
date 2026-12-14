import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/**
 * Admit one sum or difference of the potentials.
 *
 * An overflowed reduced cost would re-enter its column forever, so it throws.
 */
export function admitReducedCost(result: number): number {
  if (overflowsBinary64(result))
    throw new Error(
      "assignAutoMovieMinimumCost: the reduced costs overflow binary64",
    );
  return result;
}
