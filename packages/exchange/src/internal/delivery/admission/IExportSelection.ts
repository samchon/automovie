import type { IAutoMovieModelPart } from "@automovie/interface";

/** One part index per selected model. Null selects every indexed part. */
export interface IExportSelection {
  readonly parts: ReadonlyMap<string, IAutoMovieModelPart>;
  selection: Set<string> | null;
}
