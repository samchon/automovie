---
name: tooling
description: Maintains the shared test runner, comparison helpers, the SDK boundary check and predicate statements.
---

# Shared tooling

Keep programs out of Config. Export plain functions with unprefixed names. Node and Vite load the sources directly, so include `.ts` in relative value imports and declare no `enum` or value `namespace`.

## Configuration

Vary a setting by package only for a reason that holds for the whole package. Never add an exception for one file or test to pass a check.

- Set `format.severity` to `"off"` so `pnpm format` rewrites files without failing lint checks.
- Pass `{ deterministicPow: true }` in the lint configurations of Compiler, Geometry, Physics, Kinematics, Film and Human. Exclude the type-only Interface. Route [powers other than squares](../../../../.agents/skills/development/implementation.md#determinism) through `AutoMovieGeometryMath.pow`, or `powBinary64` inside Geometry.

## Test runner

- Load each module once across all test files in a run. Let Node load installed packages. Bundling a second copy can install an addon into a different `three`. Declare each imported installed package in the importing package's manifest.
- Build from the current sources on every run. Vitest's `fsModuleCache` keys a test file by its own text, so keep it off.
- Give each run its own output folder. Remove another run's folder only after its process has exited.
- When `UNIT_LEDGER` is set (as in CI), enforce each file's and each open step's time limit outside the worker, because a loop that never yields blocks the worker's timers. Honor longer finite timeouts declared on a test or suite hook up to `FILE_LIMIT_MS`, which bounds the whole file's wall time. Mark a stopped file or step `not finished`, fail the run and continue with the remaining files.

After changing the runner, run one suite before and after editing a workspace source it uses. Also run one suite per case.

- Importing a library addon
- Replacing modules
- Using a source that locates files beside itself

## Shared checks

- Add a comparison helper here only when it is pure, used by more than one package and independent of any package's code.
- Apply the same public entry contracts to source before emission and emitted declarations afterward. Reject any public name whose declaration is unpublished.

## Evidence policy

Change a contract clause only on the user's order. Correct a statement to match the source as the [contracts](../../../../packages/compiler/.agents/skills/contracts/SKILL.md#statements) say, and never weaken it to pass.

Base each statement on the function's implementation. Write it in the declaration's JSDoc unless the package config selects separate evidence files. Copy or generate none, add no `@evidenceExclude`, and move or delete it with its function. After changing a function or helper, review the statement of every public function that reaches it.
