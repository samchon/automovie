import { IAutoMovieFormationSlotMotion } from "@automovie/interface";

import { FORMATION_GROUND_SAMPLE_LIMIT } from "./FORMATION_GROUND_SAMPLE_LIMIT";
import { FORMATION_GROUND_SAMPLE_METRES } from "./FORMATION_GROUND_SAMPLE_METRES";

/**
 * Estimate a member's XZ offset displacement and sample its interval at the
 * same capped physical resolution.
 *
 * Member-only turns do not move the point this gate measures.
 *
 * Only endpoint displacement is modeled; the360-step cap and point proxy leave
 * sub-sample/body-envelope gaps.
 *
 * Cue seconds/metre offsets and endpoint-inclusive output are stated.
 *
 * At most361 time scalars are generated per member cue.
 *
 * The helper shares ground sampling constants/policy, not cached mutable cue
 * values.
 *
 * Only a fresh bounded array escapes; no member handle or task remains.
 */
export function formationSlotGroundSampleTimes(
  cue: IAutoMovieFormationSlotMotion,
): number[] {
  const reach: number = Math.hypot(
    cue.to.offset.x - cue.from.offset.x,
    cue.to.offset.z - cue.from.offset.z,
  );
  const steps: number = Math.min(
    FORMATION_GROUND_SAMPLE_LIMIT,
    Math.ceil((2 * reach) / FORMATION_GROUND_SAMPLE_METRES),
  );
  const span: number = cue.end - cue.start;
  return [
    cue.start,
    ...Array.from(
      { length: Math.max(0, steps - 1) },
      (_: unknown, index: number): number =>
        cue.start + (span * (index + 1)) / steps,
    ),
    cue.end,
  ];
}
