# src/services/AutoMovieCompilerMotionLoading.ts#AutoMovieCompilerMotionLoading.load

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The inputs are the archive bytes and the caller's program identity (`src/services/AutoMovieCompilerMotionLoading.ts:27-31`). The reader checks header fields, digests and the generic structure of a compilation, and treats every body alike.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

It keeps no state, changes no input byte and imports no `node:` module. The layout is the named header with its MuJoCo source (`src/internal/motion-archive/HEADER.ts`), digests and decoding are delegated to `@automovie/geometry`, and the motion check to `@automovie/kinematics`. It has no byte budget, and its JSDoc says the cost grows with the bytes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

The dedicated tests are strong: 13 of 13 passed on CI at `d7d2963f66`, with every turned bit, every truncation, another identity and form, offset views and hostile nesting. The round trip from a real compilation is not verified: `src/internal/motion-archive/storedMotion.test.ts` had 5 of 6 passing there, its person-and-glass case refused at compile by a kinematics write conflict. That was fixed in `742b5daf4d`, which has no CI run. Findings here carry the byte offset in `segments` with an empty `path`. Repair: run CI on the fixed commit and confirm the round trip.

- satisfied: false
