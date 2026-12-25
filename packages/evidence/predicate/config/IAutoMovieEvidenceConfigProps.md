# src/config/IAutoMovieEvidenceConfigProps.ts#IAutoMovieEvidenceConfigProps

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The options are a location, a reference folder, stages, native claims and descriptions of the story and the code. None names a production or a story, and `claims` carries a production's own rules as data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

The file declares one interface, and its only checker import is `import type { IEvidenceClaim }`. The public entry exports it with `export type *`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

Broken. Against `v0.5.1` the members only grew (`engineering`, and layers as a `narrative` choice), but the default of `skills` moved from `.agents/skills` to `docs` (src/internal/resolveSkillsDirectory.ts:12). The retired location is refused only for `work` and `language` (src/internal/assertProductionContractLayout.ts:22), so an unchanged configuration that omits `skills` loses its optional story checklists there. Repair: refuse the old `development` and `story` folders by name, or fall back to the old default.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

Unproven. Through `create`, tests pass `location`, `claims` (src/config/AutoMovieEvidenceConfig.test.ts:11), and `engineering: "disabled"`, `narrative` and `development` (packages/cli/src/scaffold/evidenceConfiguration.test.ts:38). The refusal of a relative `location` (src/internal/configuration/createEvidenceConfiguration.test.ts:118) and the choices of `research` (same file, lines 127 and 241) are tested on `createEvidenceConfiguration`. No test sets `skills`, or checks what `engineering` adds by default or in `evidence`. Repair: add cases through `create` for a shared `skills` folder outside the production, each `engineering` stage and a relative location.

- satisfied: false
