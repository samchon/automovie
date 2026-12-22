import type { IBodyDemand } from "./IBodyDemand";

/** The reference shortly after an instant, or before it, from which its rate is read. */
export interface IBodyDrift extends Pick<IBodyDemand, "root" | "joints"> {
  /** Seconds from the instant, negative before it. */
  readonly seconds: number;
}
