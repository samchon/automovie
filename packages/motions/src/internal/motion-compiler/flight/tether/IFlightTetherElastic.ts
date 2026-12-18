import type { IFlightTetherSpan } from "./IFlightTetherSpan";

/** An elastic span of a tethered fall, with its lowest extension. */
export interface IFlightTetherElastic {
  read: IFlightTetherSpan["read"];
  lowest: number;
  release: () => number;
}
