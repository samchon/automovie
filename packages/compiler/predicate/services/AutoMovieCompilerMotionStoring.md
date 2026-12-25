# src/services/AutoMovieCompilerMotionStoring.ts#AutoMovieCompilerMotionStoring.store

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The inputs are a compiled staging, a program identity and a byte budget (`src/services/AutoMovieCompilerMotionStoring.ts:42-48`). The writer checks that motion and report agree by digest and staging id and encodes them as plain values; no body or action is distinguished.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It keeps no state and changes no input. `maximumBytes` is in bytes and an excess is refused as `budget`, first from the array sizes before any encoding (`src/internal/motion-archive/writeStored.ts`). The header offsets come from the named table with its MuJoCo source (`HEADER.ts`), and encoding and digests are delegated to `@automovie/geometry`, the motion check to `@automovie/kinematics`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

Three faults remain. `maximumBytes: NaN` passes both limit tests and silently means no limit, and fractions are accepted against the JSDoc's whole number (`src/internal/motion-archive/writeStored.ts:23`). A compilation without a `report` throws a `TypeError` instead of a finding (`checkCompilation.ts:21-31`). The round trip of a real compilation failed on CI at `d7d2963f66` (`storedMotion.test.ts`, person and glass) and the fix in `742b5daf4d` has no CI run. The 9 dedicated tests passed, with budget pre-rejection by work count, key order and offset views. Repair: refuse a budget that is not a whole number of at least zero, refuse a missing report as a finding, and confirm CI.

- satisfied: false
