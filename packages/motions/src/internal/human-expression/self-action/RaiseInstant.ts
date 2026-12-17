import type { SelfInstant } from "./SelfInstant";

/** A raise's instants: a roll's, and the swept arm's vias up and down. */
export type RaiseInstant = SelfInstant | "lift" | "lower";
