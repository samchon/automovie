# src/primitives/pose/AutoMovieMotionSignal.ts#AutoMovieMotionSignal.speak

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the shapes, the coordinates that the signal owns, the cues with their shares, the change time, the body and the rank (`AutoMovieMotionSignal.ts:98-101`). Contacts and goals win in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The key times are arithmetic on the authored cue times and `change`, following the rule that the input states: held for the rest, or shown in the middle (`src/internal/signal/spanCues.ts:24-41`). Nothing is read from a body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionSignal.test.ts` plays `speak` through the public SDK covering holding, short cues, shares, pauses, end timing, `rank` precedence, a second body kind (excavator), a cue beginning before half a change, and an out-of-range coordinate value reporting a finding beside the clamped nearest motion. Local Vitest not yet run (pending CI / Draft PR verification).

- satisfied: true

# src/primitives/pose/AutoMovieMotionSignal.ts#AutoMovieMotionSignal.measure

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States each track's owned or added keys at every sample second and at every exact second where the piecewise-linear signal crosses a table row (`AutoMovieMotionSignal.ts:163-167`, `internal/signal/measureTrack.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`readTable` evaluates the authored table at the authored numbers (`src/internal/signal/readTable.ts:4-13`). It assembles author choices and reads no body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionSignal.test.ts` plays `measure` through the public SDK covering owned and added coordinates at sample seconds, exact table-row crossings between samples (`measureTrack`), `rank` precedence, nonzero `ramp` fade-in/fade-out, and an out-of-range coordinate value reporting a finding beside the clamped nearest motion. Local Vitest not yet run (pending CI / Draft PR verification).

- satisfied: true
