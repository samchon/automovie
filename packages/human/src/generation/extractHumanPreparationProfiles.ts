/**
 * Separate opt-in `construction.profile` and `realization.profile` payloads
 * from ordinary `human.skin.stage` timing lines emitted on preparation stderr.
 *
 * Keeps `determinismRuns[*].stages` concise while forwarding both structured
 * profile objects for report emission and missing-data inspection.
 */
export function extractHumanPreparationProfiles(
  stages: readonly Record<string, unknown>[],
): IExtractedHumanPreparationProfiles {
  let constructionProfile: Record<string, unknown> | null = null;
  let realizationProfile: Record<string, unknown> | null = null;
  const filtered: Record<string, unknown>[] = [];
  for (const entry of stages) {
    if (entry.phase === "construction.profile") {
      if (isPlainRecord(entry.profile)) constructionProfile = entry.profile;
      continue;
    }
    if (entry.phase === "realization.profile") {
      if (isPlainRecord(entry.profile)) realizationProfile = entry.profile;
      continue;
    }
    filtered.push(entry);
  }
  return {
    constructionProfile,
    realizationProfile,
    stages: filtered,
  };
}

interface IExtractedHumanPreparationProfiles {
  readonly constructionProfile: Record<string, unknown> | null;
  readonly realizationProfile: Record<string, unknown> | null;
  readonly stages: readonly Record<string, unknown>[];
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
