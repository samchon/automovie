import type { IRootCurves } from "../curve-writing/IRootCurves";

/** The curves of a root in one section, and how they were found. */
export interface ILaidRoot extends IRootCurves {
  /** The seconds between which a fit wrote each time alone, rising. Absent where nothing was fitted. */
  readonly seconds?: readonly number[];
}
