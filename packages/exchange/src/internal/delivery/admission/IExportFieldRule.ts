import type { AutoMovieExportFeature } from "@automovie/interface";

/** What a report says about a field that no file holds. */
export interface IExportFieldRule<Value> {
  feature: AutoMovieExportFeature;
  reason: string;

  /** Address below the record. Fields with one address give one outcome. */
  path: readonly string[];

  /** Whether the value has no effect, so nothing is lost. */
  neutral(value: Value): boolean;
}
