# src/services/AutoMovieCompilerMotionStoring.ts#AutoMovieCompilerMotionStoring.store

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The inputs are a compiled staging, a program identity and a byte budget (`src/services/AutoMovieCompilerMotionStoring.ts:42-48`). The writer checks that motion and report agree by digest and staging id and encodes them as plain values; no body or action is distinguished.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It keeps no state and changes no input. `maximumBytes` is in bytes and an excess is refused as `budget`, first from the array sizes before any encoding (`src/internal/motion-archive/writeStored.ts`). The header offsets come from the named table with its MuJoCo source (`HEADER.ts`), and encoding and digests are delegated to `@automovie/geometry`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/services/AutoMovieCompilerMotionStoring.test.ts` checks invalid byte limits, rejection before encoding when the arrays alone exceed the budget, and exact bytes after reloading a cut cord through an offset view. At [`280f64ad81`](https://github.com/samchon/automovie/actions/runs/51914419306/job/160506975600), `src/internal/motion-archive/storedMotion.test.ts` verified the compiled glass handoff round trip and unchanged archive size when the barrier held its final angle until 100 seconds instead of 10.

A report of another motion is refused before encoding, and a counting getter on the report records no reads on rejection. Root and coordinate corrections and a null `laid` value survive a round trip with identical bytes. The motion is not tested again, because the compiler tested it when it wrote it.

- satisfied: true
