# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.reseatWheel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a wheel's bilateral withdrawal and reinstallation through a `custodyPlace` with hub mount, clearance setback, staged goals, supporting grip and release by `handsClear`, decisive at `mounted`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/workshop-actions/prepareHumanWheelReseat.ts#prepareHumanWheelReseat`, which only emits the literal seat goal, proportional clearance target, mount target, support grip and custody place declarations bound to the precompiled `WHEEL_RESEAT` template. The Motion compiler solves the wheel path, lead and support hands.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.reseatWheel: Motion template. It composes a wheel's bilateral withdrawal and reinstallation through a `custodyPlace` with hub mount, clearance setback, staged goals, supporting grip and release by `handsClear`, decisive at `mounted`. The public SDK test `packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.remaining.test.ts` ("utensil reseatWheel refuses an unstaged wheel and hub") calls `AutoMovieMotionHumanUtensilTasks.reseatWheel` with the hub's `seat` and the wheel's `grip` named as sites of props `hub` and `wheel`, the right hand leading, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case reseats a staged wheel, so the removal and refit are unmeasured.
