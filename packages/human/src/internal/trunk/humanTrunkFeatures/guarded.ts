import type { IAutoMovieHumanTrunkFeatures, IAutoMovieLoftContract, IAutoMovieLoftRelief } from "@automovie/interface";

export function guarded(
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
