# src/build/AutoMovieHostBuild.ts#AutoMovieHostBuild.IPositionPlugin.transform

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Positions come from the given root and module id alone (`createPositionPagePlugin`); no production or subject is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Returns text in memory. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Leaves a module it does not own as it is (`undefined`). Where Vite cannot load, `internal/source-position/createSourcePositions.ts:53-61` leaves every source unwritten, which is documented and tested.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/source-position/createSourcePositions.test.ts` calls `createPositionPagePlugin(root).transform` and varies ids, packages, JSX and a missing Vite. Repair: add a test through the public name that varies module ids, roots and an absent Vite.

- satisfied: false

# src/build/AutoMovieHostBuild.ts#AutoMovieHostBuild.build

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Root and Vite instance come from the caller; the plugins and options serve every production.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/build/buildProductionPage.ts:12-17` lets `vite.build` empty the output folder before it writes, so a failed build destroys the earlier one. Repair: build into a private sibling folder and rename it over the earlier output after success.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

A failed build throws `automovie build failed in <root>` with Vite's error as `cause` (`buildProductionPage.ts:18-22`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test exercises this unit or `buildProductionPage`. Repair: add a public test that builds two unrelated pages and one that fails to build.

- satisfied: false

# src/build/AutoMovieHostBuild.ts#AutoMovieHostBuild.locateDeclarations

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Serves every production from its arguments; names no production, action, body or object and keeps no module state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

Returns a plugin object. Publishes no file and holds no lease, process or folder.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

Returns the same plugin the host's own pages use, so a position is written once; it reports no result of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/source-position/createSourcePositions.test.ts` tests `createPositionPagePlugin`. Repair: add a test through the public name that varies production roots.

- satisfied: false
