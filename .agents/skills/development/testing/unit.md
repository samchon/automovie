# Unit tests

## What to test

Each package with runtime code owns the tests for its guarantees, even when a test calls another package. Exercise each law and its failure boundaries directly. Keep a regression that a scene or a catalog entry revealed at the owner, reduced to the smallest input that reproduces it.

Write no unit test for constants, lookup tables, presets, static switches, or trivial 1-to-15-line getters, field readers, copies, formatters, wrappers or delegators. Write no existence check, type check, or assertion that repeats the implementation formula or echoes a fixture shape. Test small private helpers through the behavioral owner that calls them.

Reserve host processes and GPU rendering for E2E tests, and full simulations for a separate in-package suite.

## Expectations

Derive each expectation independently of the code under test, by hand, from a closed form, from an invariant or conservation law, or from a published reference. Compare a floating-point result with that expectation within a stated tolerance, never by deep equality. Compare two runs of the same calculation exactly.

Choose cases on both sides of each decision that can fail. Run code that reads a rig on rigs with contrasting proportions and joint hierarchies, such as a person, a horse and a machine. Keep the assertion that catches each defect when reducing cost.

- For a [ported algorithm](../foreign-source.md#licenses), cover the cases in the upstream tests that its contract admits.
- Check the [domain conditions](../implementation.md#inputs) at the operation that owns them, including refusals and the operation's own overflow.
- For a [reused buffer](../implementation.md#design-and-implementation), repeat a call after a larger, a smaller and a refused one, and nest a call where a callback permits it. Require the results of calls run alone.
- For [static errors](../convention.md#static-errors), combine independent faults with a check blocked by one fault. Assert the full ordered findings and absence of live effects.

## Work-count guards

For each optimization, pair a correctness check with a bound on the work performed. Include a change that must trigger the work and a case that must skip it. Require that an output nobody requests is never computed.

- Require zero re-preparation and zero solving during time sampling across every seek order: a late instant first, forward, backward, repeated, shuffled, and interleaved between independent readers.
- Sample the same second across frame rates and the nearest representable times on both sides of a seam.
- Require each read to equal a fresh cold read at the same instant and side, and require a changed dependency to expose a stale result.
- Count preparations, reads or rebuilds through counting getters or typed readers on existing inputs, never through test-only production parameters or wall-clock `ms` assertions.

## Suites

Put each suite beside its source as `<owner>.test.ts` or `<owner>.test.tsx`, with `assert` from `node:assert/strict` and shared pure helpers from `@automovie/config`. Assert the result of a comparison helper, because calling it alone cannot fail a test. Declare test-only imports in `devDependencies`.

Build inputs in memory from typed declarations. When a Node operation depends on filesystem semantics, use an isolated file tree outside the checkout and remove it in `finally`. Keep fixtures shared across a package's suites in that package's `src/internal/test/`, never in `test/`.

Replace a module only at a process or external boundary. Call `vi.mock`, `vi.doMock`, `vi.importActual`, `vi.importMock` and `vi.resetModules` in the test file itself under the name `vi`, because the runner finds these calls in that file's text.

Each unit-tested package owns a `vitest.config.ts` that re-exports or extends `config/vitest.config.ts`, and a `"test": "vitest run"` script. Put a heavy in-package suite in its own config and script, such as `test:cases` or `test:e2e`, so `pnpm test:unit` leaves it to its CI job. Include unit suites and `src/internal/test/` in the no-emit test program, and exclude them from everything the package builds or publishes.
