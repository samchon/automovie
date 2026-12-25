# src/lint/AutoMovieCliLint.ts#AutoMovieCliLint.PRESET

## @evidence .agents/skills/contracts/clauses.md#complete-scaffold-and-resolving-instructions

The shipped `lint.config.ts` of a production and of a workspace export this object, and the SDK ships it from the installed version, so a generated tree names no setting of this repository.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-commands-and-honest-refusal

The object is a literal of rules (src/internal/lint/PRODUCTION_LINT.ts:4-46): the same installed version lints every file alike, and no rule depends on a production or a file name.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#explicit-inputs-and-bounded-effects

The package reads and writes nothing for it. The exported object is the module's own and is not frozen, so a caller that mutates it, rather than spreading it as the shipped comment says, affects later readers in that process; the package itself never does.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-layouts

Unproven. scripts/e2e-template.ts lints a scaffolded production with it, which shows only that it loads and accepts the starter; `e2e` run 51829696225 on `0c3c9c9833` passed. No test shows that a rule reports a violating file, and the workspace configuration is never linted. Repair: lint one violating file and a workspace with the preset.

- satisfied: false
