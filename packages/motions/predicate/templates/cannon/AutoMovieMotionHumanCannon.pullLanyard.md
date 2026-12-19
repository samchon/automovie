# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.pullLanyard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the draw of the lanyard slider toggle through the affordance operation; the compiler solves the grip and pull stroke.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Passes a literal slider request with default lanyard point and the cited friction-primer wire travel constant from the authored travel, without reading the toggle.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCannon.pullLanyard` keeps its promise: Composes the draw of the lanyard slider toggle through the affordance operation; the compiler solves the grip and pull stroke. The SDK case `cannon-pull-lanyard` in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` exercises the firing hand gripping the lanyard toggle from `ready` to `strokeEnd`, the draw and recovery order and the shared motion bounds of joint limits, clearance, continuity and determinism.
