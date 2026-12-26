# src/services/AutoMovieCompilerMotionLoading.ts#AutoMovieCompilerMotionLoading.load

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The inputs are the archive bytes and the caller's program identity (`src/services/AutoMovieCompilerMotionLoading.ts:27-31`). The reader checks header fields, digests and the generic structure of a compilation, and treats every body alike.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It keeps no state, changes no input byte and imports no `node:` module. The layout is the named header with its MuJoCo source (`src/internal/motion-archive/HEADER.ts`), digests and decoding are delegated to `@automovie/geometry`, and the motion check to `@automovie/kinematics`. It has no byte budget, and its JSDoc says the cost grows with the bytes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/services/AutoMovieCompilerMotionLoading.test.ts` checks a changed bit in each byte, every truncated prefix, program and format mismatches, offset views and nested lists. Byte errors carry the offset in `segments` with an empty `path`. At [`280f64ad81`](https://github.com/samchon/automovie/actions/runs/51914419306/job/160506975600), `src/internal/motion-archive/storedMotion.test.ts` verified that four compiled motions, including the glass handoff, kept their reports and played identically on both sides of 1,000 instants each.

The report cases supply intact archives through `writeStored` independently of the public writer. They check that `load` returns no compilation and reports an unknown requested part and damaged correction and comfort entries at their own indices, in order. A compiled hinge motion retains both lists and the original bytes when stored again.

`validateAnswer` in `src/internal/motion-archive/checkCompilation.ts` checks only that a nearest outcome's `against` field is an array. Validate each opponent and verify that a damaged entry in an otherwise intact archive produces a finding at its index.

- satisfied: false
