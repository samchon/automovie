# Unit tests

## What to test

Each package tests its own guarantees, even where a test calls another package. When a scene reveals a defect, keep the smallest input that reproduces it as a test at the defect's owner.

Write no test for a constant, table, preset, static switch or trivial function of up to 15 lines, such as a getter, copy, formatter or wrapper. Write no assertion that checks only existence or a type, repeats the implementation's formula or echoes its fixture. Test a small private helper through the operation that calls it.

Start no host process or GPU rendering in a unit test.

## Cases

Choose cases on both sides of each decision that can fail. When reducing the cost of a suite, keep the assertion that catches each defect.

- Run code that reads a rig on rigs with contrasting proportions and joint hierarchies, such as a person, a horse and a machine.
- For a [ported algorithm](../foreign-source.md), cover the upstream test cases that its contract admits.
- Check the [domain conditions](../implementation.md#inputs) at the operation that owns them, including refusals and its own overflow.
- For a [reused buffer](../../optimization/reuse.md#decide), repeat a call after a larger, a smaller and a failed one, and inside a callback where one is permitted. Require the result of the call run alone.
- For [static errors](../convention.md#static-errors), combine independent faults with a check that one of them blocks. Assert the full ordered findings and that no live operation ran.

## Expectations

Derive each expectation independently of the code under test, by hand, from a closed form, from an invariant or conservation law, or from a published reference. Compare a floating-point result with it within a stated tolerance, never by deep equality. Compare two runs of one calculation exactly.

## Work-count guards

For each optimization, test the result together with a bound on the work. Include a change that must trigger the work and a case that must skip it, such as an output nobody requests. Count through a counting getter or typed reader on an existing input, never by elapsed time.

When a prepared reader is sampled over time, require no preparation, no solving and the values of a fresh read. Sample in every order, such as a late instant first, shuffled and interleaved between readers, at several frame rates and at the nearest representable times on both sides of each seam.

## Suites

Put each suite beside its source as `<owner>.test.ts` or `<owner>.test.tsx`, with `assert` from `node:assert/strict` and the comparison helpers of `@automovie/config`. Assert the result that a helper returns.

Build inputs in memory from typed declarations. Where an operation needs real files, use a temporary folder outside the checkout and remove it in `finally`. Keep fixtures that several suites share in the package's `src/internal/test/`. Never put a fixture choice, a counter or another test-only parameter into production code.

Replace a module only at a process or external boundary. Call `vi.mock` and its kin in the test file itself under the name `vi`.

Put full simulations and other heavy cases in a suite with its own config and script, so `pnpm test:unit` leaves them to their CI job. Keep suites and `src/internal/test/` out of what the package builds.
