# src/development/IAutoMovieEvidenceDevelopmentProps.ts#IAutoMovieEvidenceDevelopmentProps

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

Each stage selects fixed source folders for every production (src/internal/claims/DEVELOPMENT_SOURCES.ts), and `sources` adds further kinds as data. No stage names a production or a story.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The file imports only types and declares one interface, which the public entry exports with `export type *`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

Against `v0.5.1` the interface only gained the optional `sources`, so every earlier value is still accepted. The stages select files by patterns the checker matches itself. The moved `skills` default that decides where their checklists lie is recorded on `IAutoMovieEvidenceConfigProps`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

Broken. `composition` cites `docs/body/screenplay/**/*.md` whatever the layers are (src/internal/claims/SCREENPLAY_TEXT.ts:6, src/internal/claims/DEVELOPMENT_SOURCES.ts:54 and 61). In `mode: "layers"`, a screenplay layer with another name or root leaves that reference without a file, and the checker refuses an empty reference once a scene or film exists. Only `sources` passes through `create` (packages/cli/src/scaffold/evidenceConfiguration.test.ts:38), and no test enables `composition` with described layers. Found by reading; not run. Repair: let the production name the cited layer, or omit the screenplay citation when no layer lies there, then test a custom screenplay folder through `create`.

- satisfied: false
