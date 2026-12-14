import type { IRotorcraftArcAttitude } from "./IRotorcraftArcAttitude";

/** Prepared orientation and a bound on the body moment rate. */
export interface IRotorcraftPreparedArcAttitude {
  at: (t: number) => IRotorcraftArcAttitude;
  momentSlope: (from: number, to: number, maxInertia: number) => number;
}
