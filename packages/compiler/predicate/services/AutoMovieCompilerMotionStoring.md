# src/services/AutoMovieCompilerMotionStoring.ts#AutoMovieCompilerMotionStoring.store

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The inputs are a compiled staging, a program identity and a byte budget (`src/services/AutoMovieCompilerMotionStoring.ts:42-48`). The writer checks that motion and report agree by digest and staging id and encodes them as plain values; no body or action is distinguished.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It keeps no state and changes no input. `maximumBytes` is in bytes and an excess is refused as `budget`, first from the array sizes before any encoding (`src/internal/motion-archive/writeStored.ts`). The header offsets come from the named table with its MuJoCo source (`HEADER.ts`), and encoding and digests are delegated to `@automovie/geometry`, the motion check to `@automovie/kinematics`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/internal/motion-archive/writeStored.ts` now refuses non-integer, negative or `NaN` `maximumBytes` with a `range` finding at `maximumBytes`, and `src/internal/motion-archive/checkCompilation.ts` refuses missing `report` or `motion` with `damaged` findings instead of throwing `TypeError` (10/10 PASS locally in `src/services/AutoMovieCompilerMotionStoring.test.ts`). The round trip of a real compilation failed on CI at `d7d2963f66` (`storedMotion.test.ts`, person and glass) and the fix in `742b5daf4d` still awaits a CI run. Repair: confirm CI passes `storedMotion.test.ts`.

- satisfied: false
