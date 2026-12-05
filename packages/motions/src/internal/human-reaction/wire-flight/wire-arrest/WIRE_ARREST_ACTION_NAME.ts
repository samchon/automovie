import type { AutoMovieMotionHumanActionKey } from "@automovie/interface";

/*
 * An arrested fall on a wire (`IAutoMovieMotionHumanWireFlight.IArrest`). From
 * where it hangs raised, the body falls free for `drop` under standard gravity,
 * so it reaches `v = sqrt(2 g drop)`; the wire then takes it and decelerates it
 * uniformly to rest at the authored height, needing `a = v² / (2 d)` over the
 * remaining distance `d`; it hangs there for `HOLD`, then the wire lowers it to
 * the floor on a minimum-jerk profile, landing at rest. The body keeps the
 * posture it entered with. A fall whose deceleration would exceed the authored
 * bound, or which has no room left above the stop, is refused.
 */
/**
 * The action's name.
 */
export const WIRE_ARREST_ACTION_NAME: AutoMovieMotionHumanActionKey = "wireArrest";
