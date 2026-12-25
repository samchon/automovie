# src/narrative/IAutoMovieEvidenceNoNarrativeProps.ts#IAutoMovieEvidenceNoNarrativeProps

## @evidence .agents/skills/contracts/clauses.md#no-rules-for-one-production

The mode skips the story layers for any production with a supplied screenplay. `screenplay: "fixed"` changes the cited unit for all of them alike (src/internal/claims/createDevelopmentContractClaims.ts).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#types-only-from-the-checker

`IEvidenceClaim` is imported with `import type`, and the public entry exports the interface with `export type *`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#compatible-surface-and-one-matcher

The declaration is unchanged since `v0.5.1`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-proof-on-unrelated-layouts

Unproven. The fixed screenplay claim, the instruction claim and an extra claim are tested by name on `createEvidenceConfiguration` (src/internal/configuration/createEvidenceConfiguration.test.ts:241), not through `create`. The instruction claim reads only the top level of `docs/instructions` (src/internal/claims/createDevelopmentContractClaims.ts:89), while a described layer reads every depth. Repair: assert the exact claims through `create` and decide one instruction depth.

- satisfied: false
