# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.forwardRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Select the forward transverse roll.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates props to roll with direction set to "forward". Computes no forward tuck curvature, shoulder-roll contact arc or recovery momentum trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` ("both transverse turns pass over the back before returning to the feet"). The test runs `forwardRoll` with authored tuck and durations (`crouch: 0.8`, `invert: 0.5`, `land: 0.5`, `rise: 1`) and asserts strict cue ordering `tucked < over < rolled < risen`.
