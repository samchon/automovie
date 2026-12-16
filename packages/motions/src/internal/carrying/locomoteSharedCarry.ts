import { compileClockedLocomotion } from "../motion-compiler/composition/compileClockedLocomotion";

/** The closing step publishes arrival and ends the shared load's path. */
export const locomoteSharedCarry: ReturnType<typeof compileClockedLocomotion<"travel", "arrive">> =
  compileClockedLocomotion<"travel", "arrive">("travel", { end: "arrive" });
