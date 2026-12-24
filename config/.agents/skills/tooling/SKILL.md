---
name: tooling
description: Maintains the shared test runner, comparison helpers, the SDK boundary check and predicate statements.
---

# Shared tooling

## Test runner

- Load one instance of each module for all test files of a run. Leave an installed package to Node, because a bundled copy is a second instance and an addon can install into a different `three`. Declare each installed package a source imports in the manifest of that source's package.
- Build from the current sources on every run. Vitest's `fsModuleCache` keys a test file by its own text, so keep it off.
- Give each run its own output folder. Remove another run's folder only after its process has exited.
- Hold a file to its limit from outside the worker, since a loop that never gives back control lets no timer of the worker fire. Record a stopped file as `not finished`, fail the run for it and play the files behind it. Keep a file's limit above every limit a test states for itself.

After changing the runner, run one suite before and after a change to a workspace source it reaches, and a suite each that imports a library addon, replaces modules and reaches a source locating files beside itself.

## Comparison helpers

Add a helper here only when it is pure, used by several packages and independent of any package's code. Compare exactly only the inputs of a reuse, two runs of one calculation, whole numbers, certified signs and the floor of rounding inside a proof. Compare every other value within the tolerance of its consumer.

## SDK boundary

Inspect the public surface with the same entry contracts from sources before emission and from emitted declarations after it. Refuse a public name whose declaration is not published.

## Predicate policy

Change a contract clause only on the user's order. Correct a statement to match the source as the [contracts](../../../../packages/motions/.agents/skills/contracts/SKILL.md#verdict) say, and never weaken it to pass.

Write each statement in a `predicate/` document from the function's own implementation. Copy or generate none, add no `@evidenceExclude`, and move or delete it with its function. After changing a function or helper, review the statement of every public function that reaches it.
