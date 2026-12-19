# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.instants

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It hands the authored source and labels to the compiler entry point `AutoMovieMotionCueCompiler.instants`, which orders and filters the published instants, and returns the track unchanged.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.instants only forwards its arguments to `AutoMovieMotionCueCompiler.instants`; it filters or orders no instant itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCue.instants returns the published instants in time order under their labels, and keeps only the requested labels when it is given some. The public SDK test "sorts published instants by time and keeps only the requested labels" in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts` checks the time order of unsorted instants, including two at the same second. It also checks that a repeated call returns the same track, that the `heel` label keeps only the heel instants, and that an unknown label or an empty source gives an empty track.
