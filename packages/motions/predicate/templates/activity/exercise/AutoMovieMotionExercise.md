# src/templates/activity/exercise/AutoMovieMotionExercise.ts#AutoMovieMotionExercise.exercise

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`exercise` selects an authored exercise course recipe from `KINDS[kind]` in `AutoMovieMotionExercise.ts` (`STANDING_EXERCISES`, `LEG_EXERCISES`, `ONE_LEG_EXERCISES`, `FLOOR_EXERCISES`, `THING_EXERCISES`), where every length is declared as a dimensionless share of the performer's leg or arm span via `exerciseBody` and `limbsOf` so one recipe fits any rig without body-specific numbers. It composes only public primitives and templates on one clock: `AutoMovieMotionPassage.course` for entry and closing ways, `AutoMovieMotionPassage.repeat` for repetitions, `AutoMovieMotionGesture.gesture` for arm placements, and `AutoMovieMotionClosing.close` with public `AutoMovieMotionGrip.closes` (using `AutoMovieMotionGrip.CUPPED` joint-angle openings) for loaded hands.

`exerciseSet` in `src/internal/exercise/exerciseSet.ts` declares repetition timing as symbolic `sum` delays and per-pass contact exclusions (`every`) without summing or searching locally; `timed`, `beatsOf` and `armsOf` substitute authored `seconds` overrides, build beat declarations and forward arm targets while `spans` strips legacy `balanced` fields so no balance simulation is emitted. `sharedMoment`, `sharedFrame` and `sharedNumber` preserve draw identity across entry, repetitions and closing, and the `seconds` alias group binds authored overrides only when provided.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

