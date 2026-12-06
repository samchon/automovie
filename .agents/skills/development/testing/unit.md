# Unit tests

## Scope

Give each function under a package's `src/internal`, exported or not, its own unit suite. Skip only a function without logic of its own, such as a re-export, and record the skip with its reason.

Write no unit test for a public facade or wrapper. The suites of the internal functions it calls verify it. A public motion template is the exception: the motion skill unit-tests its plan.

## Expectations

Derive each expectation independently of the code under test:

- a value computed by hand or from a closed form;
- an invariant or conservation law the function must keep;
- each boundary, refusal and regression the function owns;
- an inverse round trip;
- the result of the open-source implementation the function ports.

Write no case that repeats a fixture, constant or data shape, asserts a type or an existence, or checks only that a call delegates.

Compare floating-point results within a stated tolerance, never by deep equality.

## Suites

Put each suite beside its source as `<owner>.test.ts`. Use `node:test` with `describe` and `test`, and `node:assert/strict`. Where a package forbids direct `node:` imports, import both from `tooling/test-runner/src/support/unit.ts`.

Build inputs in memory from typed declarations and deterministic builders. Keep a fixture that several suites share in `tooling/test-runner/src/support/<package>/`. Reduce a recorded failure to the smallest input that still reproduces it.

Keep cases independent, and group equivalent variants in a table. Never replace globals or foreign methods in a test.

Give each package a `test` script that runs its suites. Include `*.types.test.ts` in the no-emit test program and exclude them from runtime discovery. Exclude test files from production emission, package exports and published files.
