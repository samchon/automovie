---
name: tooling
description: Maintains the shared test runner, comparison helpers, the SDK boundary check, predicate statements and the unused-file sweep.
---

# Shared tooling

Keep only functions in `config/src/` and give each one that a program calls its own path in the `exports` of `config/package.json`, so the program loads nothing else. Call the check of one package from that package's `scripts/`, and the check of the whole repository from the root `scripts/`.

## Test runs

### Module identity

Load one instance of each module for all bundled test files of a run.

- Share a workspace source between test files as one chunk.
- Leave an installed package to Node, resolved from the source that imports it. A bundled copy is a second instance, so an addon can install into a different `three`.
- Declare each installed package a source imports in the `dependencies` or `devDependencies` of that source's package. The runner bundles a package that no reached manifest declares there.

Give a source that reads its own location or calls `require` its original path, so it finds the files beside it.

### Fresh inputs

Build from the current sources on every run. Reuse no output whose key omits a source the test reaches. Vitest's `fsModuleCache` keys a test file by its own text, so keep it off.

### Run folders

Give each run its own output folder, so successive runs and CI shards share no output. Remove the folder when the run closes. Remove another run's folder only after its process has exited.

### Limits

Hold a test to its limit inside the worker and a file to its limit from outside, since a loop that never gives back control lets no timer of the worker fire. Record a stopped file as `not finished`, fail the run for it and play the files behind it. Take the limit of a file from the measured time of the slowest one, and keep it above every limit a test states for itself.

### Runner checks

After changing the runner, run:

- two suites of one package in succession, expecting the second to start from a fresh output folder;
- one suite before and after a change to a workspace source it reaches, expecting the second result to follow the change;
- a suite that imports a library addon;
- a suite that replaces modules;
- a suite that reaches a source locating files beside itself.

## Comparison helpers

Add a helper here only when it is pure, used by several packages and independent of any package's code. Write each comparison under the [acceptance](../../../../.agents/skills/development/implementation.md#inputs) and [tolerance](../../../../.agents/skills/development/testing/unit.md#expectations) rules.

## SDK boundary

Inspect the public surface twice with the same entry contracts: from sources before emission and from emitted declarations after it.

Resolve each exported symbol through aliases and merged namespaces to its declarations. Refuse a public name whose declaration lies in a test, an executable, a bin or a file the package excludes from publication. Report internal aliases and local declarations so a reviewer sees what an entry exposes.

Refuse relative imports that cross package folders, including dynamic imports and import types in tests.

## Predicate policy

Change a contract clause only on the user's order. Correct a statement to match the source as the [contracts](../../../../packages/motions/.agents/skills/contracts/SKILL.md#verdict) say, and never weaken it to pass.

Write each statement in a `predicate/` document, never in a source file. Give each function its own statement, cite a contract clause rather than the function itself, and repeat no statement text across functions.

Satisfy the contract in code before ending a section of its statement with `- satisfied: true`. Write each statement from the function's own implementation, copy or generate none, add no `@evidenceExclude`, and move or delete it with its function. After changing a function or helper, review the statement of every public function that reaches it.

Give each package with statements a `scripts/satisfied.ts`, and run it in the package's `evidence` script after the Evidence checker, joined with `&&`.

## Unused files

Change the roots and deletion rules of the [unused-file sweep](../../../src/internal/reachability/classifyUnusedFiles.ts) together with the tests of its classifier.
