# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.bowViolin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Template `AutoMovieMotionHumanMusic.bowViolin` composes `AutoMovieMotionHumanBase.entered` (requiring `p.bow` held in the right hand) with `AutoMovieMotionHumanInstrumentStroke.bowHair` across the four fixed phases `approach`, `ready`, `contact` and `lift`, reversing `travel` on an up-bow while preserving the sounding point and decisive `contact` instant.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function only orders `p.travel` as `[p.travel[1], p.travel[0]]` for `"up"` and binds the four caller durations (`approach`, `lower`, `duration`, `recover`), string site (`string1` or `string4`), tilt, sounding share and clearance into `Stroke.bowHair`; bow trajectory, hair contact and arm IK belong to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK feature cases in `packages/motions/src/executable/cases/feature/violinFeatures.ts` (`"bow"`) compile `AutoMovieMotionHumanMusic.bowViolin` and judge the compiled bow stroke together with the shared joint-range, clearance, continuity and balance verdicts.
