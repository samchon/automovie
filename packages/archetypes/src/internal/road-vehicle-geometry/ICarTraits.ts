import type { ICarBody } from "./ICarBody";

/** What the parts of a car read of its body. */
export interface ICarTraits extends ICarBody.IBase {
  /** What lies behind the cabin. */
  rear: ICarBody["rear"];

  /** Whether a wall stands behind the last row of seats. */
  parted: boolean;

  /** Whether a load room has a sliding door on the kerb side. */
  sliding: boolean;

  /** Whether the rear side doors reach over the rear wheels, which cut their edge. */
  passes: boolean;
}
