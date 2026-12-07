import type { ISpan as IPrepareHumanFlightTetherSpan } from "./ISpan";

/** An elastic span of a tethered fall, with its lowest extension. */
export interface IElastic {
  read: IPrepareHumanFlightTetherSpan["read"];
  lowest: number;
  release: () => number;
}
