# src/session/IAutoMovieCompilerKeepRequest.ts#IAutoMovieCompilerKeepRequest.run

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The caller chooses the key and the synchronous operation. In `internal/records/keepResult.ts`, the entry, key and program identity select the stored object. Only queries requested by the callback contribute rows. The callback's own return value may contain a reader and is never used as an archive row.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

`AutoMovieCompiler.keepResult` opens an archive only for the callback and restores the previous archive in `finally`. It compares the source snapshot and the compiler, runtime, platform and architecture before calling the operation, after it returns and after a write. The query name, version and recorded reads govern reuse. `writeArchive` prefixes the Geometry plain-content rows with their 32-byte digest. `readArchive` checks the digest and row structure before use. Publication compares the generation observed on read and counts the bytes only on success.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/keepResult.test.ts` runs model, environment, staging and film requests across sessions and edits, counts executions and compares the restored result. The missing model and failed read retain both the reference error and storage warning. A lost generation or failed write leaves the answer with zero stored bytes. An edit inside the callback produces the original error followed by `stale` and skips publication. A missing answer or invalidated snapshot gives no current value. `internal/records/keepResult.test.ts` also checks malformed archive rows and cleanup when a callback throws.

- satisfied: true
