import type { IExposure } from "./IExposure.ts";

/** Independently traced public entry graph. */
export interface IPublicEntry {
  readonly entry: string;
  readonly exposures: readonly IExposure[];
  readonly operations: readonly string[];
  readonly problems: readonly string[];
}
