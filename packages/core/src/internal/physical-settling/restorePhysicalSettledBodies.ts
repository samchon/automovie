import type { IAutoMoviePhysicalControllerCheckpoint } from "@automovie/interface";

import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import type { IPhysicalSettledMembership } from "./IPhysicalSettledMembership";

/**
 * Rebuild a restored run's settled state from its controller checkpoint.
 * The restored world keeps the settled segments kinematic, so the binding
 * read them as authored; they stay the solver's own.
 */
export function restorePhysicalSettledBodies(
  bound: IAutoMovieCorePhysicalBinding,
  checkpoint: IAutoMoviePhysicalControllerCheckpoint,
  membership: IPhysicalSettledMembership,
): void {
  for (const [body, held] of Object.entries(checkpoint.settled ?? {})) {
    const at: number = bound.ids.indexOf(body);
    membership.write(at, structuredClone(held));
    for (const bone of Object.keys(held))
      if (!bound.dynamic[at]!.includes(bone)) bound.dynamic[at]!.push(bone);
  }
  for (const [body, count] of checkpoint.still ?? [])
    bound.still[bound.ids.indexOf(body)] = count;
}
