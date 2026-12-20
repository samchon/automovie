# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanStirrup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes `approach`, `draw` and `spanned` phases through `rangedPlay` combining `Foot.plant` on the crossbow's `stirrup`, forward `Trunk.lean` and `Grip.drive` sliding the `string` by the authored travel.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Takes `approach`, `draw`, `release`, `travel` and `lean` directly from the author and resolves omitted drawing hand via the compiler's `dominant` side rule without hardcoding draw lengths or phase durations.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `spanStirrup plants the foot in the stirrup while drawing the string` in `packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.test.ts` compiles `AutoMovieMotionHumanCrossbow.spanStirrup` through `AutoMovieCompiler` and checks `draw < spanned`, foot and hand contacts on the crossbow, and string `nock` displacement.
