# src/templates/activity/exercise/AutoMovieMotionJuggling.ts#AutoMovieMotionJuggling.juggle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`juggle` returns one act: the things wait in their ends, the pattern repeats and the last holds take them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Holds, pattern, times and stance are inputs, and the flights follow from them in the compiler.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionJuggling.test.ts` plays `stance: UNSTATED` and a `stance` with `bearings`, finite `lasts` and `lasts: null`, non-empty `after` and `after: []`, and ends of two bodies through the SDK. `AutoMovieMotionExercises.manner.test.ts` plays `juggle` under a manner with two seeds, two skill table values, outside-id preservation, and flight height checks. With the stated `stance`, the play case reads that its bearing was compiled into a relation that keeps the body where it stands (`src/internal/test/staging/assertRootBearing.ts`).

- satisfied: true
