# src/services/AutoMovieCompilerRecording.ts#AutoMovieCompilerRecording.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The only input is the session's registry. Each definition is registered under the name and options its owner gives, and its input is passed through as one key (`src/services/AutoMovieCompilerRecording.ts:28-64`). Nothing is read from a declaration here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

Making the records registers nothing until `record` is called, and each computation runs only when asked. All state is the registry's; the adapter is a thin wrapper that its JSDoc ties to the session registry. `identity` and `equals` affect cost only, and a name used twice throws. It has no budget or format of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

The 12 tests of `src/services/AutoMovieCompilerRecording.test.ts` passed on CI at `d7d2963f66` and vary inputs, versions, read and unread edits, kept errors and expired contexts. All use an internal `createDatabase()` without a capacity, so none compares an edited session with a fresh one and none reads a record again after eviction. Repair: add a fresh-session comparison and a `capacity: 0` case over the same edits.

- satisfied: false
