import type { IArchetypePublishedExport } from "./IArchetypePublishedExport";

/** What the package root and its subpaths publish, read from source alone. */
export interface IArchetypePublishedGraph {
  /** Public calls and exports outside `models/garment/`, in path order. */
  readonly entries: readonly IArchetypePublishedExport[];

  /** Declaring files under `models/garment/`, which this migration leaves out. */
  readonly garmentModules: readonly string[];

  /** Files other than folder indexes that only pass exports on. */
  readonly bridgeModules: readonly string[];
}
