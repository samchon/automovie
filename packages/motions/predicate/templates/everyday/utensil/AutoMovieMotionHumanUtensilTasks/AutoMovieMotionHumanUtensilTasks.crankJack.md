# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.crankJack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a free hand taking a jack's live handle and turning its hinge through a `gripDrive` operand with the authored signed angle and timing, decisive at `turned`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The grip drives a signed swing on the handle’s own hinge. The jack supplies any follower travel.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Test suite `AutoMovieMotionHumanUtensilTasks.remaining.test.ts` exercises `crankJack`. The crank case requests a signed 30-degree stroke on an unstaged jack handle. A refusal must identify the jack and carry an input path.
