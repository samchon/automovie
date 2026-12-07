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

Put each suite beside its source as `<owner>.test.ts` or `<owner>.test.tsx`. Import `describe`, `it` and `test` directly from `vitest` and `assert` directly from `node:assert/strict` in every package; unit suites and `src/internal/test/` are excluded from production builds and browser bundles. Never wrap `vitest` or `node:assert/strict` through `test/`, and never use `TestValidator` or Chai. Import shared pure test helpers (`nclose`, `vclose`, `qclose`, `throwsError`) from `@automovie/config`.

Build inputs in memory from typed declarations and deterministic builders. Keep fixtures shared across a package's suites in that package's `src/internal/test/`, never in `test/`. Reduce a recorded failure to the smallest input that still reproduces it.

Keep cases independent, and group equivalent variants in a table. Never replace globals or foreign methods in a test.

Give each package its own `vitest.config.ts` (re-exporting `config/vitest.config.ts`) and `"test": "vitest run"` script covering `src/**/*.test.{ts,tsx}` (excluding legacy `test_*.test.*`). Include unit suites and `src/internal/test/` in the no-emit test program, and exclude unit suites and `src/internal/test/` from production emission, Evidence, package exports and published files.
