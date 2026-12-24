# Unit tests

## What to test

Each package tests its own guarantees, even where a test calls another package. Test each law and both sides of each boundary at which it can fail. When a scene reveals a defect, keep the smallest input that reproduces it as a test at the defect's owner.

- Run code that reads a rig on rigs with contrasting proportions and joint hierarchies, such as a person, a horse and a machine.
- For a [ported algorithm](../foreign-source.md), cover the upstream test cases that its contract admits.
- Check the [domain conditions](../implementation.md#inputs) at the operation that owns them, including refusals and its own overflow.
- For a [reused buffer](../../optimization/reuse.md#decide), repeat a call after a larger, a smaller and a failed one, and inside a callback where one is permitted. Require the result of the call run alone.
- For [static errors](../convention.md#static-errors), combine independent faults with a check that one of them blocks. Assert the full ordered findings and that no live operation ran.

Write no test for a constant, table, preset, static switch or trivial function of up to 15 lines, such as a getter, copy, formatter or wrapper. Write no assertion that checks only existence or a type, repeats the implementation's formula or echoes its fixture. Test a small private helper through the operation that calls it.

## Expectations

Derive each expectation independently of the code under test, by hand, from a closed form, from an invariant or conservation law, or from a published reference. Compare a floating-point result with it within a stated tolerance, never by deep equality. Compare two runs of one calculation exactly.

When reducing the cost of a suite, keep the assertion that catches each defect.

## Work-count guards

For each optimization, test the result together with a bound on the work. Include a change that must trigger the work, a case that must skip it and an output that nobody requests. Count through a counting getter or typed reader on an existing input, never by elapsed time.

For sampling over time, require no preparation, no solving and the values of a fresh read at the same instant. Read in every order, such as a late instant first, backward, repeated, shuffled and interleaved between readers, at several frame rates and on both sides of each seam.

## Suites

Put each suite beside its source as `<owner>.test.ts` or `<owner>.test.tsx`, with `assert` from `node:assert/strict` and the comparison helpers of `@automovie/config`. Assert what a helper returns, because calling it alone cannot fail a test.

Build inputs in memory from typed declarations. Where a Node operation depends on the filesystem, use a temporary folder outside the checkout and remove it. Keep fixtures that several suites of a package share in its `src/internal/test/`. Never put a fixture choice, a counter or another test-only parameter into production code.

Replace a module only at a process or external boundary. Call `vi.mock` and its kin in the test file itself under the name `vi`, because the runner finds these calls in that file's text.

Put full simulations and other heavy cases in a suite with its own config and script, so `pnpm test:unit` leaves them to their CI job. Include every suite and `src/internal/test/` in the no-emit test program, and exclude them from everything the package builds or publishes.
