# src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.blend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The scene's own seconds for a named transition are looked up. The blending is done by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It reads a table that the author passes in.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The durations of the test's table have to come back in order, from reflex to deliberate.

# src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.phase

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A cut from one cycle to another happens at a marker both have.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The marker serves as the entry as well.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A resolved row must leave and enter at that marker and keep window, blend and contacts of the scene.

# src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.row

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A window, a kind and an entry describe one allowed cut. Whether it is taken is decided when the film is built.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Names of windows and blends are replaced by the author's values, and a missing kind becomes `inertialize`.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Named and authored windows are compared, and two scenes with different seconds must give different rows.

# src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.table

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Rows are gathered under the action they lead to.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Their order is that of the scene.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two targets with their rows are compared, including the row for any action.
