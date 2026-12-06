import type { Step } from "./Step";
import type { EVENTS } from "./EVENTS";

/**
 * The transfer's instants, by phase and by event.
 */
export type TransferInstant =
  | Step
  | "start"
  | "end"
  | (typeof EVENTS)[keyof typeof EVENTS];
