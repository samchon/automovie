# src/narrative/IAutoMovieEvidenceCitation.ts#IAutoMovieEvidenceCitation

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

A citation names a layer of the production and patterns inside it. `createLayerReference` builds its reference from those values alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The file declares one interface and imports nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

`v0.5.1` had no such type. `except` patterns are applied by the one matcher and by the checker itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

Broken. `single: true` without `hosts` gives a claim without `symbol` (src/internal/claims/narrative/createLayerClaims.ts:84), so every file and heading of the citing layer becomes a host, and the checker requires each host, tagged or not, to cite exactly one unit. A document with a title and sections then cannot express one citation per file. Through `create`, tests pass `layer`, `except` and `units` (packages/cli/src/scaffold/evidenceConfiguration.test.ts:38), not `exclusion` or `single`, and no test combines `single` with an omitted `hosts`. Found by reading the code and the checker's rule; not run. Repair: make `single` default `hosts` to `"file"` or refuse the combination, then test it through `create`.

- satisfied: false
