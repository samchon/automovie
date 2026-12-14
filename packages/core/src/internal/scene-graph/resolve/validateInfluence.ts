import type { IAutoMovieConstraintError } from "@automovie/interface";

import { worldDriverInfluenceFinding } from "./worldDriverInfluenceFinding";

/**
 * Check the numeric range of a world-driver influence.
 *
 * Zero and one are admitted. Values outside that interval throw with the
 * supplied driver label.
 */
export function validateInfluence(label: string, influence: number): void {
  const finding: IAutoMovieConstraintError | null = worldDriverInfluenceFinding(
    label,
    "$input.influence",
    influence,
  );
  if (finding !== null) throw new Error(finding.reason);
}
