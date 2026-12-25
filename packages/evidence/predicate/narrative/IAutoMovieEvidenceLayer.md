# src/narrative/IAutoMovieEvidenceLayer.ts#IAutoMovieEvidenceLayer

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

A layer's name, folder, files, stage, citations, checklists and outline are all data. `createLayerStory` names no layer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The file imports only types, and the public entry exports it with `export type *`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

`v0.5.1` had no such type. `files` follow the one matcher's rules, which the comparison test holds to the checker's.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

Broken. The comment says outline entries match the files one to one. Without the outline contract pair each file only cites one H2 part, and a missing outline file adds no claim (src/internal/claims/narrative/createOutlineClaims.ts:132). With the pair, `a/b.md` and `a--b.md` share one anchor (src/internal/manuscript/layerEntryAnchor.ts:6), so one of them can stay unlisted. Through `create`, `name`, `root`, `files` and `cites` are tested (packages/cli/src/scaffold/evidenceConfiguration.test.ts:38); `stage`, `instructions`, `contracts` and `outline` are tested on internal builders only. Found by reading; not run. Repair: state or enforce the contract condition, refuse colliding anchors, and test those four members through `create`.

- satisfied: false

# src/narrative/IAutoMovieEvidenceLayer.ts#IAutoMovieEvidenceLayer.ICitation

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The relation adds only the host kind to a citation between two layers the production names.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The interface extends a local type and imports nothing from the checker.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

`v0.5.1` had no such type, so no earlier configuration depends on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

Broken. The comment says an omitted `hosts` accepts a citation under any heading. With `single: true` it instead requires one under every heading and file (src/internal/claims/narrative/createLayerClaims.ts:84). Through `create`, only relations without `hosts` or `single` are tested (packages/cli/src/scaffold/evidenceConfiguration.test.ts:38); joined relations are tested on `createLayerClaims` (src/internal/claims/narrative/createLayerClaims.test.ts:31). Repair: that of `IAutoMovieEvidenceCitation`.

- satisfied: false
