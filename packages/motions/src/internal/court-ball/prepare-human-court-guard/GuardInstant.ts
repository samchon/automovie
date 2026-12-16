import type { GuardPhase } from "./GuardPhase";

/** Every instant the guard's parts may name. */
export type GuardInstant = GuardPhase | "start" | "end";
