import type { IReadingEntry } from "./IReadingEntry";

/** Who names a moment: where its names are looked up and which part of a pass it has. */
export interface IMomentReader extends Pick<
  IReadingEntry,
  "scope" | "phase" | "address"
> {}
