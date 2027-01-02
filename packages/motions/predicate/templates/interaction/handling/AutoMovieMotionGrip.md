# src/templates/interaction/handling/AutoMovieMotionGrip.ts#AutoMovieMotionGrip.closes

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`closes` delegates to `grip.closes` in `src/internal/handling/grip.ts`, returning an authored `AutoMovieMotionClosing.IGrasp` declaration with public digit joint references (`bodyOf.joint`), opening bends (`bends`), optional `parts`, and either `stands` bends (when `closed` is stated) or per-segment contact closing `members`. The `FINGERS` table in `src/internal/whole-body/FINGERS.ts` stores dimensionless joint angles in degrees chosen within joint ranges for hands of any size; `spread` and each digit's `later` delay are named once via `sharedNumber`, and `depth` and `on` pass unchanged to `AutoMovieMotionClosing.close` with zero local arithmetic, clearance checking or physics.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

