/*
 * One horse jump over the obstacles authored in the trajectory's footing, and the
 * scripted baulk that stops before them.
 *
 * The jump keeps the canter's own footfalls up to the takeoff stride. In that
 * stride the trailing hind lands `GAP` of a stride after the first hind, so
 * both hinds push off together, and the non-leading fore lands `FORE` after the
 * final hind liftoff; between the two the hoof clock holds still
 * (`QuadrupedRideClock.IHold`) while the body flies a ballistic arc at the
 * trajectory's constant ground speed. The limbs keep their posture on the trunk
 * while the clock holds. The flight's length is the least that lifts the
 * displayed body, in that posture, over each rail and ditch by the authored
 * clearance: the centre of mass's path is concave, so each part only needs the
 * clearance at the two ends of its window over the obstacle, which gives the
 * flight in closed form (`leastEquineFlight`). The canter stride and takeoff
 * spot that need the shortest flight are taken, the approach's strides
 * lengthening or shortening within the gait's declared timing spread to reach
 * that spot, read on the posture at the middle of a nominal flight
 * (`spotEquineTakeoff`),
 * and planEquineFlight then measures the flown, tucked and pitched body through
 * the whole flight and settles the flight on the least that clears.
 *
 * The push-off and the landing are resolved by the trunk's plan
 * (`EquinePitch`): the centre of mass rises from rest to the takeoff velocity
 * while the hinds push, flies its parabola while the trunk turns nose-down at
 * the measured rate, and sinks to rest over the first fore stance, so the
 * body's height, pitch and their rates are continuous through both. Every swing
 * in the flight is carried in the flying body's frame from its own liftoff
 * (`EquineFlightClock.swing`).
 */
/**
 * The highest admitted obstacle top above the ground, metres: FEI Jumping
 * Rules, "no obstacle may exceed 1.70 m in height" (FEI 2020 jumping rule
 * update,
 * https://usef.org/forms-pubs/-z5NhC_-qkc/important-fei-rule-updates-2020).
 */
export const EQUINE_JUMP_HEIGHT: number = 1.7;
