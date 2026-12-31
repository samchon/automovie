import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingCurve,
} from "@automovie/interface";

import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import { boundKeys } from "../motion-measuring/boundKeys";
import { listAtoms } from "../staging-reading/listAtoms";

/** Resolve a lead on its original clock, or return null if no key arrives. */
export function bindLead(
  statement: IAutoMovieResolvedStatement,
  lead: AutoMovieResolvedNumbers<IAutoMovieStagingCurve>,
  seconds: Float64Array,
): IMeasureBound | null {
  const moments: number[] = listAtoms(statement).flatMap((atom) =>
    atom.type === "moment" && atom.path[0] === "lead" ? [atom.moment] : []);
  const keys = lead.keys.map(({ value, rate }, index) => ({
    second: seconds[moments[index]!] ?? Infinity,
    value,
    rate: rate ?? null,
  }));
  return keys.some(({ second }) => second !== Infinity) ? boundKeys(keys) : null;
}
