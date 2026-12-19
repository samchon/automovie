# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.opponent

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a surfacePatch frame target for a virtual opponent at the given height line and range; the compiler places it relative to the performer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal surfacePatch target with a none-face descriptor and zero offset from optional props, without pose or body reads.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGuard.opponent declares: Places a virtual opponent as a surface-patch frame target at the authored height line and range, using the middle line at the blow's own range when absent. The public SDK test packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts ("opponent places a surface patch on a virtual target and keeps the authored line and range") calls opponent with defaults and with line "high" and range 0.6, checks each is a fresh surfacePatch with zero offset placement and virtual centre kind none, and checks the authored line and range are carried or absent as supplied.
