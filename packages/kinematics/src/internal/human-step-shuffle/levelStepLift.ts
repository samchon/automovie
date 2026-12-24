import type { IHumanAction } from "../human-action/IHumanAction";

/**
 * Level-ground swing clearance in metres when no sourced observation was supplied.
 *
 * AutoMovie 3c0be7ab40 defaults/HUMAN_DEFAULT_ENTRIES.ts:395 and
 * step/stepShuffleResult.ts use Killeen et al. 2017 (doi:10.1038/s41598-017-02189-y).
 * Leave an explicit observation to prepareFootwork for validation and conversion.
 */
export function levelStepLift(row: IHumanAction["row"]): number | undefined {
  return row.defaults.some((use) => use.key === "step.clearance")
    ? undefined
    : 0.015;
}
