# Unit tests

## Coverage

Test the logic of every function under a package's `src/internal`, exported or not. Cover each outcome, boundary, refusal and regression it owns. Use the fewest cases that distinguish them.

Test a public facade that only delegates with one case that shows the delegation. Exercise public contracts through the package entry point.

## Scope

Call the smallest operation that owns the behavior, and import package-private operations by relative path. Supply prepared inputs to test a composition's decisions, and test each part directly.

Put a case that needs a module of a package it depends on in the depending package's suite. Put a case that needs two packages with no dependency between them under [integration checks](integration.md).

Keep cases independent and repeatable. Group equivalent variants in a table. Keep each assertion that catches a distinct defect.

## Files

Put each suite beside its source as `<Owner>.test.ts` or `<behavior>.test.ts`. Use `node:test` with `describe` to group related cases and `test` or `it` to register them. Name suites after their operation and cases after the behavior they verify.

Comment when the derivation of an independent expectation, a unit of measure or a fixture choice needs explanation.

Give each package a `test` script that runs its suites. Include `*.types.test.ts` in the no-emit test program and exclude them from runtime discovery. Exclude test files and fixtures from production emission, package exports and published files.

## Fixtures

Build inputs in memory from typed declarations and deterministic builders. Define expected results in typed source independently of the code under test. Type checking then flags fixtures that no longer match the contract.

Reduce a recorded failure to the smallest input that still reproduces it. For tests of file I/O, create the files from typed values within the test.

Keep a fixture one package's suites share in that package's `test/fixtures`. Keep fixtures and adapters that several packages share under `test/src/support`.

## Assertions

Use `node:assert/strict` for assertions. Where a package forbids direct `node:` imports, import the test functions and strict assertions from `test/src/support/unit.ts`.

Observe the owning operation's result or its own output. Pass inputs through the operation's interfaces and leave globals and foreign methods intact. Compare floating-point results within a stated tolerance.

## Migration

Identify the contract each legacy case observes. Write a new case against the smallest owning operation instead of moving or copying the legacy case.

Combine equivalent cases when an independent surviving check detects the same defect. Preserve distinct outcomes, boundaries and refusals.

Delete the legacy case once its replacement passes. Record each old ID in the migration's pull request, with its new suite and title or the removal reason and the check that preserves the behavior.
