import type { IBodyReading } from "./IBodyReading";
import type { IContactWait } from "./IContactWait";

/** Which bodies need the movement of which others, over the whole staging. */
export interface IBodyReadings {
  /** The readings whose seconds are known. */
  readonly readings: readonly IBodyReading[];

  /** One entry for each contact whose second is still to be found. */
  readonly waits: readonly IContactWait[];
}
