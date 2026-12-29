import type { IAutoMovieSolidCombination as Solid } from "@automovie/interface";

import type { ISolidRegion } from "./ISolidRegion";
import { combineSolids } from "./combineSolids";
import { prepareSolidMembership } from "./prepareSolidMembership";

/** Retain the occupied sections only when repeated point queries are requested. */
export function prepareSolidCombination(
  input: Solid,
  onPair?: (a: string, b: string) => void,
): Solid.IAnswer<Solid.IReader> {
  const regions: ISolidRegion[] = [];
  const answer = combineSolids(input, regions, onPair);
  if (!answer.success) return answer;
  return { success: true, value: { result: answer.value, contains: prepareSolidMembership(regions) } };
}
