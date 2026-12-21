---
name: tooling
description: Keeps shared test runs, comparison helpers, the SDK boundary check, the predicate check and the unused-file sweep exact across workspace packages.
---

# Shared tooling

## Test runs

Each run bundles its selected test files and the workspace sources they reach with esbuild. Vite serves watch mode and the test files that replace modules.

### Module identity

Load one instance of each module for all bundled test files of a run.

- Share a workspace source between test files as one chunk.
- Leave an installed package to Node, resolved from the source that imports it. A bundled copy is a second instance, so an addon can install into a different `three`.
- Declare each installed package a source imports in the `dependencies` or `devDependencies` of that source's package. The runner bundles a package that no reached manifest declares there.

Give a source that reads its own location or calls `require` its original path, so it finds the files beside it.

Call `vi.mock`, `vi.doMock`, `vi.importActual`, `vi.importMock` and `vi.resetModules` in the test file itself under the name `vi`. The runner selects Vite by finding these calls in the test file's text, and a call in an imported helper cannot replace a bundled module.

### Fresh inputs

Build from the current sources on every run. Reuse no output whose key omits a source the test reaches. Vitest's `fsModuleCache` keys a test file by its own text, so keep it off.

### Run folders

Give each run its own output folder, so successive runs and CI shards share no output. Remove the folder when the run closes. Remove another run's folder only after its process has exited.

### Runner checks

After changing the runner, run:

- two suites of one package in succession, expecting the second to start from a fresh output folder;
- one suite before and after a change to a workspace source it reaches, expecting the second result to follow the change;
- a suite that imports a library addon;
- a suite that replaces modules;
- a suite that reaches a source locating files beside itself.

## Comparison helpers

Add a helper here only when it is pure, used by several packages and independent of any package's code. Write each comparison as a plain [acceptance test](../../../../.agents/skills/development/convention.md#inputs), such as `difference <= tolerance`. Let each call state its tolerance, as the [unit test rules](../../../../.agents/skills/development/testing/unit.md) require.

## SDK boundary

Inspect the public surface twice with the same entry contracts: from sources before emission and from emitted declarations after it.

Resolve each exported symbol through aliases and merged namespaces to its declarations. Refuse a public name whose declaration lies in a test, an executable, a bin or a file the package excludes from publication. Report internal aliases and local declarations so a reviewer sees what an entry exposes.

Refuse relative imports that cross package folders, including dynamic imports and import types in tests.

## Predicate policy

The predicate check is disabled. Write or change predicate statements only on the user's order.

`check-predicate.ts` runs the Evidence checker against `packages/archetypes` and `packages/motions` and applies [inspectPredicateStatements](../../../src/evidence/inspectPredicateStatements.ts). Reject statements written in source files instead of `predicate/`, statements shared across multiple functions, self-citations and duplicated statement text across functions. Keep the policy and its unit tests aligned when changing claim layouts.

Satisfy the contract in code before writing its statement. Write each statement from the function's own implementation, copy or generate none, add no `@evidenceExclude`, and move or delete it with its function. After changing a function or helper, review the statement of every public function that reaches it.

## Unused files

After a liquidation or any change that removes callers, run `pnpm unused <package...> --apply` from the repository root and commit the deletions with that change. The [unused-file sweep](../../../src/unused/README.md) states its roots and deletion rules. Change those rules in `classifyUnusedFiles.ts` and its test together.
