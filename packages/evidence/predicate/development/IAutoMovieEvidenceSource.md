# src/development/IAutoMovieEvidenceSource.ts#IAutoMovieEvidenceSource

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

A source is data: a name, file patterns, symbol kinds, checklists and cited layers. `resolveSources` (src/internal/configuration/createEvidenceConfiguration.ts) treats every name and folder alike.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

`EvidenceProgrammingSymbol` and the citation type are imported with `import type`, and the public entry exports the interface with `export type *`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

`v0.5.1` had no such type, so no earlier configuration depends on it. `files` go to the checker unchanged, and `cites` are pre-selected by the one matcher.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

Unproven. Through `create`, two sources with `name`, `files` and `cites` and the default `symbol` are checked on a function and a class (packages/cli/src/scaffold/evidenceConfiguration.test.ts:38). No test passes `checklists` or an explicit `symbol` through `create`; those and the two errors are tested on internal builders (src/internal/claims/createDevelopmentContractClaims.test.ts:59, src/internal/configuration/createEvidenceConfiguration.test.ts:428). Repair: add a source with a checklist and an explicit symbol through `create`, and both errors.

- satisfied: false
