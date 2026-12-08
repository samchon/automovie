import type {
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieLoftContract,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

/**
 * An optional piece's windows, or none and one diagnostic when it breaks
 * its contract.
 *
 * @param producer The piece's name.
 * @param level Its construction level.
 * @param diagnostics The list a broken piece is recorded in.
 * @param make The piece's windows.
 * @returns The windows, or none.
 */
export function humanTrunkFeaturesGuarded(
  producer: string,
  level: number,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
  make: IAutoMovieHumanTrunkFeatures.GuardedMake,
): IAutoMovieLoftRelief[] {
  try {
    return make();
  } catch (error) {
    diagnostics.push({
      producer,
      level,
      contract:
        "a trunk feature's window over its own footprint, single-signed and inside the chart",
      detail: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}
