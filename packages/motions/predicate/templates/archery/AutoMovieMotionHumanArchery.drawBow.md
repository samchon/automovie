# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.drawBow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an entered-posture overlay on `raise`, `draw` and `drawn` phases combining a side-on `Trunk.turn`, `Look.at` gaze, bow-arm `Reach.arm` on the authored sight `line`, bow carry, `Grip.drive` sliding the bow `string` and curled drawing digits.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Accepts authored `raise`, `draw`, `hold`, `line` and optional `drawTravel` directly, falling back only to a proportional anchor target on `line` for the compiler to measure string travel and limb kinematics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `drawBow brings the drawing hand onto the string at full draw` in `packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.test.ts` compiles `AutoMovieMotionHumanArchery.drawBow` through `AutoMovieCompiler` and checks `draw` before `drawn` plus `gripRight` meeting `bow.string` within site tolerance at `drawn`.
