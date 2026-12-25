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

src/lint/AutoMovieCliLint.test.ts verifies every configured rule, the `no-restricted-syntax` `Math.random` selector and message, format settings and the absence of repository-internal boundary or import rules; verifies that both shipped production and workspace `lint.config.ts` export `AutoMovieCliLint.PRESET`; runs `@ttsc/lint`'s `createTtscPlugin` factory on both production and nested-member workspace layouts (proving upward workspace config discovery and refusal on unsupported inline plugin options); and scripts/e2e-template.ts runs `pnpm run lint` (`ttsc --noEmit`) end-to-end on a packed production (CI `e2e` run 51829696225 passed on `0c3c9c9833`). Unit tests do not spawn a cold Go rebuild of `ttsc` inside `unit (rest)` (whose CI job restores no `ttsc` plugin cache). Verified on Windows (`AutoMovieCliLint.test.ts`: 2/2 passed in 1.04s).

- satisfied: true
