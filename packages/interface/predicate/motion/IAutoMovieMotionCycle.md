# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc says what a cycle is, which readers phase-lock to it, that it is a pure function of film seconds and that a speed-following cycle is closed-form in distance.

## @evidence contracts/development/design.md#principled-representation

Phase, completed count, instantaneous period and footfalls are all functions of seconds, so the clock keeps no state between reads. The engine's `AutoMovieEngineMotionCycle` builds every published cycle and guarantees the phase lies in [0, 1) and the count is a non-negative integer.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is A4's single periodic clock (#4329, K5 and H8): A3's `ICycleSpan` phase-locks a phrase to it, gait laws read footfalls and crank or oar laws read the phase.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.name

## @evidence contracts/development/common.md#meaningful-documentation

The cycle's name, unique within its plan, with examples.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.phase

## @evidence contracts/development/common.md#meaningful-documentation

The phase in turns in [0, 1), zero at the reference event.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.count

## @evidence contracts/development/common.md#meaningful-documentation

The whole cycles completed by a second, zero before the first completes.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.period

## @evidence contracts/development/common.md#meaningful-documentation

The instantaneous seconds per cycle, infinite while the cycle stands.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.footfalls

## @evidence contracts/development/common.md#meaningful-documentation

Each planting effector's footfall timing in the plan's effector order, empty for a cycle that plants nothing.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IFootfall

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names one effector's place in a Hildebrand gait diagram.

## @evidence contracts/development/design.md#principled-representation

Touchdown share and duty factor are Hildebrand's two gait variables, so a footfall table states a gait completely; the ranges are stated per field.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Gait laws and posting or pedalling phrases read exactly these two numbers per effector.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IFootfall.effector

## @evidence contracts/development/common.md#meaningful-documentation

The planting effector's id.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IFootfall.touchdown

## @evidence contracts/development/common.md#meaningful-documentation

The touchdown as a share of the cycle in [0, 1).

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IFootfall.duty

## @evidence contracts/development/common.md#meaningful-documentation

The share of the cycle the effector stands, in (0, 1).

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITime

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a constant-frequency cycle over a window and the engine function that reads it.

## @evidence contracts/development/design.md#principled-representation

A start, an optional end, a frequency and an offset fix the turns in closed form; the engine refuses a frequency that is not positive or an end that does not follow the start.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A flag's flap, a fan or a metronome needs no more; distance-driven and caller-driven cycles are separate variants.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITime.name

## @evidence contracts/development/common.md#meaningful-documentation

The published cycle's name.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITime.start

## @evidence contracts/development/common.md#meaningful-documentation

The film second it starts turning; it holds before.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITime.end

## @evidence contracts/development/common.md#meaningful-documentation

The film second it stops turning, after the start, or never when absent.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITime.frequency

## @evidence contracts/development/common.md#meaningful-documentation

Positive cycles per second.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITime.offset

## @evidence contracts/development/common.md#meaningful-documentation

The phase at the start in [0, 1), zero when absent.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITime.footfalls

## @evidence contracts/development/common.md#meaningful-documentation

The constant footfall table, none when absent.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IDistance

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a once-per-stride cycle, the integral its turns are and the engine function that reads it.

## @evidence contracts/development/design.md#principled-representation

A speed profile with constant-acceleration phases and a piecewise-linear stride table make `∫ ds / L(v)` closed-form; the engine refuses an empty table, a nonpositive length, a negative speed and speeds that do not strictly increase.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Gait tables state stride length by speed rows, and courses publish their speed profile (`IAutoMovieMotionCourse.IPlan.profile`), so a legged law passes both through without conversion.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IDistance.name

## @evidence contracts/development/common.md#meaningful-documentation

The published cycle's name.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IDistance.profile

## @evidence contracts/development/common.md#meaningful-documentation

The mover's progress along its path in time.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IDistance.strides

## @evidence contracts/development/common.md#meaningful-documentation

The stride rows, at least one with strictly increasing speeds, interpolated linearly and held beyond the ends.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IDistance.offset

## @evidence contracts/development/common.md#meaningful-documentation

The phase where the path begins in [0, 1), zero when absent.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IDistance.footfalls

## @evidence contracts/development/common.md#meaningful-documentation

The constant footfall table, none when absent.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITurns

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a cycle whose turns another closed form gives, with the wheel and crank examples, and the engine function that publishes it.

## @evidence contracts/development/design.md#principled-representation

The caller states turns, period and their inverse; the engine derives phase and count the same way as for every cycle, from the offset as the count's base.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A wheel's spin follows its own rolled length and a crank's follows the driven wheel less coasting (N4's vehicle laws); neither is a single speed profile with one stride table, and without this variant the phase and count arithmetic would be duplicated in motions.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITurns.name

## @evidence contracts/development/common.md#meaningful-documentation

The published cycle's name.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITurns.offset

## @evidence contracts/development/common.md#meaningful-documentation

The turns before the start in [0, 1), from which completed cycles count; zero when absent.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITurns.turns

## @evidence contracts/development/common.md#meaningful-documentation

Turns at a second with the offset included, continuous and non-decreasing.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITurns.period

## @evidence contracts/development/common.md#meaningful-documentation

Positive seconds per cycle at a second, infinite at rest.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITurns.when

## @evidence contracts/development/common.md#meaningful-documentation

The inverse of the turns, infinite for turns never reached.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.ITurns.footfalls

## @evidence contracts/development/common.md#meaningful-documentation

The constant footfall table, none when absent.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IStride

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names one stride-table row.

## @evidence contracts/development/design.md#principled-representation

A speed and the stride length there are one sample of `L(v)`; ordering and positivity are admitted by `fromDistance`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the speed-to-stride column of a gait table's rows and nothing more.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IStride.speed

## @evidence contracts/development/common.md#meaningful-documentation

Speed along the path in metres per second, at least 0.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IStride.length

## @evidence contracts/development/common.md#meaningful-documentation

The positive distance per cycle at that speed, metres.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IPlanned

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the engine-planned cycle as the published clock with its continuous turns and their inverse.

## @evidence contracts/development/design.md#principled-representation

Turns are continuous and non-decreasing, so `when` is their well-defined first-reach inverse; the engine establishes both for each kind of cycle.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Plans compute their events (touchdowns, top dead centres) from `when` at plan time, as A4's determinism rule 6 requires; readers that only phase-lock see the base contract.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IPlanned.turns

## @evidence contracts/development/common.md#meaningful-documentation

Continuous turns since the start with the offset, the offset before the start.

# src/motion/IAutoMovieMotionCycle.ts#IAutoMovieMotionCycle.IPlanned.when

## @evidence contracts/development/common.md#meaningful-documentation

The first film second reaching some turns: the start at or below the offset and infinity beyond what the cycle reaches.
