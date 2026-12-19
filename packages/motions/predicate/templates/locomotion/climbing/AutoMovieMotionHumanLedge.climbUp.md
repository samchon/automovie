# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.climbUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls ledgeAscend with the climb-up family and standing ending, composing the authored rim grips, top footsteps and press, step, transfer and finish postures on the sequence clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

climbUp delegates to ledgeAscend, which only maps the authored frames and poses into literal support contacts and keys, uses OTHER_SIDE for the trailing foot and binds them to its module-constant AutoMovieMotionCompiler.human composition; the compiler resolves the mantle and stand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLedge.climbUp declares: Calls ledgeAscend with the climb-up family and standing ending, composing the authored rim grips, top footsteps and press, step, transfer and finish postures on the sequence clock. The public SDK feature cases in packages/motions/src/executable/cases/feature/climbFeatures.ts ("climb-ledge-hang", "hang", "climb-scramble-ledge") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
