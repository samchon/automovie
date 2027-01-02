# src/templates/locomotion/walking/AutoMovieMotionAnimal.ts#AutoMovieMotionAnimal.does

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`does` accepts either a caller-authored `IRow` or a named act from `ANIMAL_ACTS` in `src/internal/legged/ANIMAL_ACTS.ts`, whose displacements are dimensionless shares of the caller's `size` parameter scaled symbolically through `sized.times` so one row serves rigs of any scale. `size`, `trunk`, `ground` and foothold places/turns are named once via `sharedNumber` and `sharedFrame`, and optional `symmetry` is attached as a public group symmetry. It composes only public `AutoMovieMotionTravel.go`, `AutoMovieMotionPassage.course` (with `balanced: []`), `AutoMovieMotionPosture.play` and `AutoMovieMotionPosture.layOver` on one clock, omitting `joints` and `swings` when absent and performing no local arithmetic, balance simulation or contact search.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

