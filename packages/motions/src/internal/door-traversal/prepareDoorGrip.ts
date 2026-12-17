import type { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { HumanTravelLeafOpenDoorInstant as Instant } from "./HumanTravelLeafOpenDoorInstant";
import { compileDoorGrip } from "./compileDoorGrip";

/**
 * Take the handle from the entered stance or from the placed walk round the
 * leaf. The grip judges its lean against that support while keeping the
 * original reach context. Operand zero is the grip and operand one the walk.
 * A walk refused with a playable prefix publishes only that prefix on its
 * realized span, without events or the occurrence's policy.
 */
export const prepareDoorGrip: Record<
  "entered" | "plan",
  ReturnType<typeof AutoMovieMotionCompiler.human<Instant>>
> = {
  entered: compileDoorGrip({ type: "entered", props: {} }),
  plan: compileDoorGrip(
    { type: "input", operation: "actionPlan", index: 1 },
    { events: "none", policy: "omit" },
  ),
};
