import type { IRigRoom } from "./IRigRoom";

/** One bound of a coordinate, with what gives it. */
export interface IRigBound {
  readonly value: number;
  readonly reason: IRigRoom.Reason;

  /** Its change for one unit of each coordinate that moves it. */
  readonly slopes: readonly (readonly [coordinate: number, slope: number])[];
}
