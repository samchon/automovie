# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.reseatWheel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a wheel's bilateral withdrawal and reinstallation through a `custodyPlace` with hub mount, clearance setback, staged goals, supporting grip and release by `handsClear`, decisive at `mounted`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The placement requests the hub mount, a supported grip interval and an axial clearance goal in the hub frame.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Test suite `AutoMovieMotionHumanUtensilTasks.remaining.test.ts` exercises `reseatWheel`. The reseating case names the wheel, hub and supporting grip. The compiler must identify the missing wheel or hub with an input path.
