# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.pullLanyard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the draw of the lanyard slider toggle through the affordance operation; the compiler solves the grip and pull stroke.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Passes a literal slider request with default lanyard point and the cited friction-primer wire travel constant from the authored travel, without reading the toggle.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCannon.pullLanyard: Composes the draw of the lanyard slider toggle through the affordance operation; the compiler solves the grip and pull stroke. The SDK test file `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` plays the feature case `cannon-pull-lanyard`. An average performer stands 0.55 m behind the stock field gun's lanyard toggle, facing it, and after a 0.3 s stand plays `pullLanyard` on the gun. The case requires `ready`, `strokeEnd` and `relax` in order, and the right hand in contact with the gun from `ready` to `strokeEnd`.
