# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.quiverDraw

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Layers an arrow-site reach, precision grip closure and optional lift-off over the entered posture; the compiler plans the reach, grasp and lifted arrow.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal aimed reach, default grip-load, optional lift-off frame course and custody carry declarations from authored params and default site names, without solving the arm.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanArchery.quiverDraw: Layers an arrow-site reach, precision grip closure and optional lift-off over the entered posture; the compiler plans the reach, grasp and lifted arrow. The feature case `archery-quiver-draw` in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` has an archer stand, take a horse bow by its grip in the left hand and take a 0.78 m arrow lying at the right hand's reach with `quiverDraw`, naming the bow and no quiver. It requires a declared grip contact of the right hand on the arrow and one of the left hand on the bow to be open at `drawn`. It does not read the precision grip's site, the lift height or a quiver's socket.
