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

src/config/AutoMovieEvidenceConfig.public.test.ts exercises `IAutoMovieEvidenceSource` through `AutoMovieEvidenceConfig.create` with `checklists`, an explicit `symbol`, and `cites`, as well as both error paths (a source answering nothing and a source citing a story layer under `mode: "none"`), complementing packages/cli/src/scaffold/evidenceConfiguration.test.ts. `pnpm --filter @automovie/evidence exec vitest run --maxWorkers=1` passed 20/20 files (53/53 tests).

- satisfied: true
