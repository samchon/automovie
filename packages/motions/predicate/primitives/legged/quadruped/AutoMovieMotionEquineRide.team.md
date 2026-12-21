# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.team

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Place each harnessed model by rank and lateral spacing relative to the moving pole.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.team` maps each horse through the static `PLACES[props.hitch]` `(spacings, ranks)` table into a `hitched` trajectory referencing `props.pole`, leaving team formation placement and gait synchronization to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `a four-in-hand stands each horse its spacings beside the pole and its ranks ahead, and all walk on` in `AutoMovieMotionEquineRide.test.ts` compiles a four-in-hand team and checks wheeler/leader lateral spacing, rank length, off-leader lead `0.2 m` and forward walk progress.
