# src/production/AutoMovieHostProductionPage.ts#AutoMovieHostProductionPage.IWriteProps.script

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

The caller writes its own program from the module's specifier.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

A failing script leaves no page (`internal/page/writeProductionModulePage.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Its error reaches the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

`production/AutoMovieHostProductionPage.test.ts` passes a script through `writeModulePage` but asserts nothing it receives or writes. Repair: assert the specifier and the written script for two module paths and a throwing script.

- satisfied: false

# src/production/AutoMovieHostProductionPage.ts#AutoMovieHostProductionPage.IWrittenPage.remove

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Removes this run's entries only.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Keeps the folder and its cache, as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A removal failure throws.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

`production/AutoMovieHostProductionPage.test.ts` asserts only that the HTML entry is gone, for one page. Repair: assert the script entry, the kept folder and two concurrent pages.

- satisfied: false

# src/production/AutoMovieHostProductionPage.ts#AutoMovieHostProductionPage.planViteConfig

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Derived from the page's paths; the deduplicated libraries serve any production.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Pure plan. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

States `false` for an absent configuration or public folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

The one public test (`production/AutoMovieHostProductionPage.test.ts`) plans a single page that has a configuration file. Repair: add pages without a configuration or public folder.

- satisfied: false

# src/production/AutoMovieHostProductionPage.ts#AutoMovieHostProductionPage.writeModulePage

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Root, module, kind, title and body come from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Refuses a missing module before writing and removes its files on failure (`internal/page/writeProductionModulePage.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/page/writeProductionModulePage.ts:50` puts `title` into the HTML unescaped, so `<` or `&` damages the page without refusal. Repair: escape it.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

The public test writes one page for one module and no failure path; refusals are tested only on `writeProductionModulePage`. Repair: add a missing module, a broken configuration and a second page kind through `writeModulePage`.

- satisfied: false
