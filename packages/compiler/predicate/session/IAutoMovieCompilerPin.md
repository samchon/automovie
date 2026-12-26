# src/session/IAutoMovieCompilerPin.ts#IAutoMovieCompilerPin.release

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`createSession.pin` binds the release method of the source pin allocated by `createDatabase.pin`. Its only selection is the identity of that pin in the session's map. Two pins on one entry can hold the same forest without sharing a release.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

Outside a transaction, `release` deletes one map entry. Repeating the deletion leaves every other pin and the live entry intact. The database checks that map in `bindRoots.run` before executing a pinned query, including one reached through a previously obtained family. Release neither opens a family nor edits a forest or a prepared answer. The database forbids changing pin ownership during a transaction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

The next bound request returns `stale` with no result because the released source is no longer available. In `src/AutoMovieCompiler.test.ts`, the shared table test releases the pin after a tangent query. The repeated pinned request fails while a sibling returns the original tangents without another execution. The independent entries test checks the snapshot across a refused batch and live edits before release.

- satisfied: true
