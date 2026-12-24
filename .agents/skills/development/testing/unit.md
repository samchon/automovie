# Unit tests

## What to test

Each package with runtime code owns the tests for its guarantees. Exercise each law and its failure boundaries directly with independent inputs. A scene or a catalog entry can reveal a missing case. Keep the regression at the owner even if the catalog later drops that example.

Write unit tests for non-trivial behavior that can break:

- algorithms, numerical and geometric invariants, and conservation laws;
- inverse round trips and published reference vectors;
- domain boundaries, edge cases, refusals and error contracts;
- parsers, encoders and state transitions;
- bug regressions, reduced to the smallest input that reproduces the failure.

Write no unit test for constants, lookup tables, presets, static switches, or trivial 1-to-15-line getters, field readers, copies, formatters, wrappers or delegators. Write no existence check, type check, or assertion that repeats the implementation formula or echoes a fixture shape. Test small private helpers through the behavioral owner that calls them.

## Expectations

Derive each expectation independently of the code under test, by hand, from a closed form, from an invariant or conservation law, or from a published reference. Compare a floating-point result with that expectation within a stated tolerance, never by deep equality. Compare two runs of the same calculation exactly.

Choose cases on both sides of each decision that can fail. Run code that reads a rig on rigs with contrasting proportions and joint hierarchies, such as a person, a horse and a machine. Use the smallest typed fixture that exposes a failure. Keep the assertion that catches each defect when reducing cost. Reserve host processes and GPU rendering for E2E tests, and full simulations for a separate in-package suite.

For a [ported algorithm](../foreign-source.md#licenses), cover the cases in the upstream tests that its contract admits.

Check the [domain conditions](../convention.md#inputs) at the operation that owns them, including refusals and the operation's own overflow.

For a [reused buffer](../convention.md#design-and-implementation), repeat a call after a larger, a smaller and a refused one, and nest a call where a callback permits it. Require the results of calls run alone.

For [static validation](../convention.md#public-sdk), combine independent faults with a check blocked by one fault. Assert the full ordered findings and absence of live effects.

## Work-count guards

For each optimization, pair a correctness check with a bound on the work performed. Include a change that must trigger the work and a case that must skip it. Require that an output nobody requests is never computed. A matching result alone can hide needless computation, and a low count can hide a stale result.

Guard fixed preparation and bounded work deterministically. Require zero re-preparation and zero solving during time sampling across every seek order: a late instant first, forward, backward, repeated, shuffled, and interleaved between independent readers. Sample the same second across frame rates and the nearest representable times on both sides of a seam. Require each read to equal a fresh cold read at the same instant and side, and require a changed dependency to expose a stale result. Count preparations, reads or rebuilds through counting getters or typed readers on existing inputs, never through test-only production parameters or wall-clock `ms` assertions.

## Suites

Put each suite beside its source as `<owner>.test.ts` or `<owner>.test.tsx`. Import `describe`, `it` and `test` from `vitest`, `assert` from `node:assert/strict`, and shared pure helpers from `@automovie/config`.

Assert the result of a comparison helper. Calling a predicate alone cannot fail a test.

Build inputs in memory from typed declarations and deterministic builders. When a Node operation depends on filesystem semantics, use an isolated file tree outside the checkout and remove it in `finally`.

Keep fixtures shared across a package's suites in that package's `src/internal/test/`, never in `test/`. Keep cases independent and group equivalent variants in tables. Replace a module only at a process or external boundary. Call `vi.mock`, `vi.doMock`, `vi.importActual`, `vi.importMock` and `vi.resetModules` in the test file itself under the name `vi`. The runner selects Vite by finding these calls in the test file's text, so a call in an imported helper cannot replace a bundled module.

Test in-memory behavior in the package that owns it, even when it calls another package. Declare test-only imports in `devDependencies` and keep them out of runtime dependencies and public exports. For example, a unit test may use Three.js to inspect a camera or a posed mesh without drawing pixels.

Each unit-tested package owns a `vitest.config.ts` that re-exports `config/vitest.config.ts` or merges its own settings into it, and a `"test": "vitest run"` script covering its unit `src/**/*.test.{ts,tsx}` suites. Put a heavy in-package suite in its own config and script, such as `test:cases` or `test:e2e`, so `pnpm test:unit` leaves it to its CI job. Include unit suites and `src/internal/test/` in the no-emit test program, and exclude them from production emission, browser bundles, package exports and published files.
