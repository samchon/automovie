import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { sumTolerance } from "../least-work/sumTolerance";
import type { IStatedTie } from "./IStatedTie";

/** Greatest slack of a stated tie that counts as none, as for a coupling of a rig. */
export function tieTolerance(
  { near, past }: Pick<IStatedTie, "near" | "past">,
  law: IAutoMovieResolvedRig.ISum | IAutoMovieResolvedRig.ITable,
): number {
  if (law.type === "table") return near[law.follower]!;
  const allowed: Float64Array = law.least === law.most ? near : past;
  const own: number = sumTolerance(law, (one) => allowed[one]!);
  // A sum of flat tables never changes, so any tolerance tells the same of it.
  return own > 0 ? own : allowed[law.coordinates[0]!]!;
}
