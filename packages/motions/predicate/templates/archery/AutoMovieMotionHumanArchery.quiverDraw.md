# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.quiverDraw

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an entered-posture overlay through `rangedPlay` that selects the drawing hand (explicit, opposite the bow holder or dominant), takes the arrow's `nockGrip` with a precision `Grip.on`, lifts clear of an optional quiver `socket` or to the carry place, and retains the bow in the other hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

References the compiler's `grip.load` and `lift.height` defaults and symbolic `aimed` reach lengths while binding only authored prop, site, quiver, hand and lift parameters into declaration data.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `quiverDraw takes the arrow in the free hand while keeping the bow` in `packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.test.ts` compiles `AutoMovieMotionHumanArchery.quiverDraw` through `AutoMovieCompiler` and verifies both right-hand arrow custody and left-hand bow retention at `drawn`.
