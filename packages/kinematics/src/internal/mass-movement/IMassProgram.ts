import type { IMassRow } from "./IMassRow";

/** A linear program over the forces of contacts and the place of their sum. */
export interface IMassProgram {
  /** Size of each unknown, so that the solver sees numbers near 1 for every body. */
  readonly units: readonly number[];

  readonly rows: readonly IMassRow[];
}
