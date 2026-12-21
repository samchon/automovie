# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.instants

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Select the requested published instants and retain source order at equal times.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanCue.instants` returns `{ type: "instants", source, ...(names === undefined ? {} : { names }) }` without filtering labels or sorting timestamps locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"sorts published instants by time and keeps only the requested labels"` in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts` prepares `AutoMovieMotionHumanCue.instants` through the public motion session, verifying stable tie ordering at `0.5 s`, label filtering (`["heel"]`, `["absent"]`), repeatability and empty inputs.
