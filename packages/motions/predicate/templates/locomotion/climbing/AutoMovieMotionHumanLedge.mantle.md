# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.mantle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Traverses the ledge ascent through ledgeAscend as a mantle ending crouched, combining rim grips, lead and trailing foot plants and authored press, step, transfer and finish postures on the sequence clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

ledgeAscend builds only literal support contacts and posture keys from the authored grip and foot frames and pose records, looks up the trailing side through OTHER_SIDE, and binds them to its module-constant AutoMovieMotionCompiler.human composition; the compiler solves the press, foot plants and balance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLedge.mantle declares: Traverses the ledge ascent through ledgeAscend as a mantle ending crouched, combining rim grips, lead and trailing foot plants and authored press, step, transfer and finish postures on the sequence clock. The public SDK feature cases in packages/motions/src/executable/cases/feature/climbFeatures.ts ("climb-ledge-hang", "hang", "climb-scramble-ledge") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
