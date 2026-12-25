import type { IAutoMovieExportSource } from "@automovie/interface";

/** State a source whose records its caller keeps unchanged, so that nothing is copied or released. */
export function stateExportSource(
  records: Pick<IAutoMovieExportSource.IGeneration, "revision" | "models" | "scenes" | "clips">
    & Partial<IAutoMovieExportSource.IGeneration>,
): IAutoMovieExportSource {
  return {
    acquire: (): IAutoMovieExportSource.IGeneration => ({
      basis: "right-handed-y-up",
      metersPerUnit: 1,
      captureBytes: 0,
      production: null,
      resources: [],
      outcomes: [],
      release(): void {},
      ...records,
    }),
  };
}
