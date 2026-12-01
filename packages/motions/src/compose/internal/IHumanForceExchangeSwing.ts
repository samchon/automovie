import type { IHumanForceExchangeSwingState } from "./IHumanForceExchangeSwingState";

/** A swing over a fulcrum, read by seconds since the break. */
export interface IHumanForceExchangeSwing {
  /** Seconds from the break to the release. */
  release: number;

  /** The state at a second, held at the release after it. */
  sample(seconds: number): IHumanForceExchangeSwingState;
}
