# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hand reaching a site, closing, moving a gripped prop through stages and opening, with optional placement and custody; the Motion compiler solves the reach, digits, prop path and release.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only returns the literal `gripOn` operation containing the supplied props.
