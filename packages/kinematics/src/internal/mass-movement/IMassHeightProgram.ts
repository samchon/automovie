import type { IMassProgram } from "./IMassProgram";

/** The program of the height of a mass. */
export interface IMassHeightProgram extends IMassProgram {
  /** Unknown accelerations at the begin and the end of each span, or `null` in a flight. */
  readonly pushes: readonly (readonly [begin: number, end: number] | null)[];
}
