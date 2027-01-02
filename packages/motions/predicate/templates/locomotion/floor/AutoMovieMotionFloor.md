# src/templates/locomotion/floor/AutoMovieMotionFloor.ts#AutoMovieMotionFloor.down

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`down` maps the caller's public `onto: Onto` discriminant (`seat`, `back`, `front`, `hands`, `fours`) through `WAYS[onto]` and `ENDS[onto]` in `AutoMovieMotionFloor.ts` to the declared descent sequence in `floorWays` (`src/internal/whole-body/floorWays.ts`), emitting one public `AutoMovieMotionPassage.course` via `course`. Every support position and elbow bend comes from the caller's `form` (leg-length shares shared once through `formed` and `limbsOf(body)`), `ground` is shared once via `sharedFrame`, and authored `still` and optional `seconds` overrides pass unchanged (with the `seconds` alias group emitted only when overrides are present). `way.balanced` is not forwarded to `AutoMovieMotionPassage.course`, so zero balance simulation or local arithmetic occurs.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/locomotion/floor/AutoMovieMotionFloor.ts#AutoMovieMotionFloor.up

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`up` maps the caller's public `off: Onto` discriminant through `UP_WAYS[off]` in `AutoMovieMotionFloor.ts` to the declared ascending sequence in `floorWays` (`src/internal/whole-body/floorWays.ts`) and emits one public `AutoMovieMotionPassage.course` via `course`. All support positions and elbow bends read the caller's `form` (dimensionless leg shares named once in `formed`), `stood` and `ground` pass as frame/instant references, `still` and optional `seconds` overrides are forwarded unchanged, and `way.balanced` is not forwarded to `AutoMovieMotionPassage.course`. No local arithmetic, contact search or balance simulation is performed.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

