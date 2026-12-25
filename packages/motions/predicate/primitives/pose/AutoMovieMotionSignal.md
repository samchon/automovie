# src/primitives/pose/AutoMovieMotionSignal.ts#AutoMovieMotionSignal.speak

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the shapes, the coordinates that the signal owns, the cues with their shares, the change time, the body and the rank (`AutoMovieMotionSignal.ts:98-101`). Contacts and goals win in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The key times are arithmetic on the authored cue times and `change`, following the rule that the input states: held for the rest, or shown in the middle (`src/internal/signal/spanCues.ts:24-41`). Nothing is read from a body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionSignal.test.ts:19-61` covers holding, a short cue, a share, a pause and the end on one arm. Unproven: `rank`, a second body kind, a cue that begins before half a change and the finding for a value the coordinate cannot take. Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/pose/AutoMovieMotionSignal.ts#AutoMovieMotionSignal.measure

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The outcome is that coordinates follow the signal through their tables, but keys are emitted only at the sample seconds (`AutoMovieMotionSignal.ts:165-168`). Where the number crosses a table row between two samples, the declared values leave the table: with the samples 600 to 1400 and a first row at 800 (`AutoMovieMotionSignal.test.ts:76-82`), the stick already moves at 0.75 s although the table holds it until the number passes 800. Emit a key at each second at which the number crosses a row, or declare the table to the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`readTable` evaluates the authored table at the authored numbers (`src/internal/signal/readTable.ts:4-13`). It assembles author choices and reads no body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionSignal.test.ts:63-97` covers owned and added coordinates on an excavator at the sample seconds only, which hides the lost rows. Unproven: values between samples, `rank`, a nonzero `ramp` and the finding for a value out of range. Add those cases. The suite was not run in this review.

- satisfied: false
