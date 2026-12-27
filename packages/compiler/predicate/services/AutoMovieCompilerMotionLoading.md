# src/services/AutoMovieCompilerMotionLoading.ts#AutoMovieCompilerMotionLoading.load

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The inputs are the archive bytes and the caller's program identity (`src/services/AutoMovieCompilerMotionLoading.ts:27-31`). The reader checks header fields, digests and whether report and motion belong together, and reads no body.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It keeps no state, changes no input byte and imports no `node:` module. The layout is the named header with its MuJoCo source (`src/internal/motion-archive/HEADER.ts`), and digests and decoding are delegated to `@automovie/geometry`. It has no byte budget, and its JSDoc says the cost grows with the bytes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/services/AutoMovieCompilerMotionLoading.test.ts` checks a changed bit in each byte, every truncated prefix, program and format mismatches, offset views and nested lists. Byte errors carry the offset in `segments` with an empty `path`. At [`280f64ad81`](https://github.com/samchon/automovie/actions/runs/51914419306/job/160506975600), `src/internal/motion-archive/storedMotion.test.ts` verified that four compiled motions, including the glass handoff, kept their reports and played identically on both sides of 1,000 instants each.

Archives written through `writeStored`, independently of the public writer, show that `load` refuses a report of another motion or staging and names the field. A compiled hinge motion retains its corrections and comfort and the original bytes when stored again. The motion itself is not tested on loading: it was tested when it was compiled, and the identity and the payload digest tell that the same program wrote these bytes and nothing changed since.

- satisfied: true
