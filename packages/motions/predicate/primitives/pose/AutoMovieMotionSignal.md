# src/primitives/pose/AutoMovieMotionSignal.ts#AutoMovieMotionSignal.speak

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the shapes, the coordinates that the signal owns, the cues with their shares, the change time, the body and the rank (`AutoMovieMotionSignal.ts:98-101`). Contacts and goals win in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The builder passes the shapes, cues and `change` into a `tracks` declaration of source `intervals` and leaves the key times to the compiler (`src/internal/statement/declareTracks.ts`). It reads nothing from a body. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionSignal.test.ts` plays `speak` through the public SDK covering holding, short cues, shares, pauses, end timing, `rank` precedence, a second body kind (excavator), a cue beginning before half a change, and an out-of-range coordinate value reporting a finding beside the clamped nearest motion. `AutoMovieMotionSignal.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true

# src/primitives/pose/AutoMovieMotionSignal.ts#AutoMovieMotionSignal.measure

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the authored samples, the tables that read them and the ramp as a `tracks` declaration of source `samples`; the sample seconds and table crossings are the compiler's (`AutoMovieMotionSignal.ts:163-167`, `src/internal/statement/declareTracks.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The builder evaluates no table; samples and rows pass into the declaration and no body is read. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionSignal.test.ts` plays `measure` through the public SDK covering owned and added coordinates at sample seconds, exact table-row crossings between samples, `rank` precedence, nonzero `ramp` fade-in/fade-out, and an out-of-range coordinate value reporting a finding beside the clamped nearest motion. `AutoMovieMotionSignal.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true
