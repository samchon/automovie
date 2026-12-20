# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanCranequin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes `approach`, `wind` and `spanned` phases through `rangedPlay` pairing `Grip.drive` turning the crossbow `crank` with a `holdsProp` branch that keeps an entered support hold or, when `steady` is requested, braces the explicit `foreEnd` site.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Consumes authored `approach`, `wind`, `release` and `angle` values and declares symbolic `dominant` and `holdsProp` selections without computing winding speed or crank kinematics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `spanCranequin winds the crank and optionally braces the explicit foreEnd site` in `packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.test.ts` compiles `AutoMovieMotionHumanCrossbow.spanCranequin` through `AutoMovieCompiler` and checks `wind < spanned`, sustained right-hand contact and crank rotation travel at `spanned`.
