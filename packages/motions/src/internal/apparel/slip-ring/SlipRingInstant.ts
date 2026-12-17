import type { SlipRingPhase } from "./SlipRingPhase";

/** The ring's instants on the prepared clock, with the announced `ready`. */
export type SlipRingInstant = SlipRingPhase | "ready" | "start" | "end";
