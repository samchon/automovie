import type { IPlayedOpening } from "./IPlayedOpening";

/** Lazy lookup of per-opening clearance obstacles keyed by JSON-encoded opening path. */
export interface IPlayedOpenings {
  /** Every opening path installed by the space, in declared order. */
  readonly paths: readonly (readonly string[])[];

  /** Resolve and cache obstacles for the requested opening path, or return undefined if absent. */
  get(key: string): IPlayedOpening | undefined;
}
