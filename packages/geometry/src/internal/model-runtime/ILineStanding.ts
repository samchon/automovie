import type { ILineStop } from "../model-lines/ILineStop";
import type { IStanding } from "./IStanding";

/** What a line passes at rest, and how it moves. */
export interface ILineStanding extends IStanding {
  /** The round body about the place, with its directions at rest. Absent for a point. */
  readonly round: Pick<ILineStop.IRound, "radius" | "axis" | "side"> | undefined;
}
