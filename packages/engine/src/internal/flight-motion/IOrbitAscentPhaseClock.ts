import type { IOrbitAscentFlight } from "./IOrbitAscentFlight";

/** An admitted interval with a pure state reader in seconds since its start. */
export interface IOrbitAscentPhaseClock {
  start: number;
  end: number;
  read: (t: number) => IOrbitAscentFlight;
}
