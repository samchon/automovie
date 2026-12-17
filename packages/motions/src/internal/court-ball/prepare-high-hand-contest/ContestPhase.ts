import type { ContestInstant } from "./ContestInstant";

/** The contest's named phases. */
export type ContestPhase = Exclude<ContestInstant, "start" | "end">;
