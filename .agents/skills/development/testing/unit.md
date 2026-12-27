# Unit tests

## What to test

Test each guarantee of a package on the smallest input that exercises it, even when the operation calls another package. Keep whole scenes and whole people out of unit tests. When a scene reveals a defect, reproduce it at the operation that owns it.

Write no test for a constant, table, preset, static switch or trivial function of up to 15 lines, such as a getter, copy, formatter or wrapper. Write no assertion that checks only existence or a type, repeats the implementation's formula or echoes its fixture. Test a small private helper through the operation that calls it.

Start no host process or GPU rendering in a unit test.

## Regression tests

For each guarantee a change adds, repairs or could break, keep a test that proves it now and detects a later regression. Use an existing case if it already does both. Choose a concrete way the guarantee could fail and assert what would distinguish that failure for the caller. Cover the relevant results, boundaries, ordered findings, state transitions and side effects. Leave other implementation choices free.

For example, if a rejected update must preserve the previous value, checking the error alone would miss a write before rejection. Store one value, submit an invalid replacement, check the finding and read the original value back. For a [repair](../repair.md#verification), verify that the test catches the original defect.

## Cases

Choose cases by the distinct decisions, boundaries and interactions they exercise. Omit redundant combinations of independent inputs when one case can check each guarantee separately.

- Run code that reads a rig on small rigs with contrasting proportions and joint hierarchies, such as those of a person, a horse and a machine.
- For a [ported algorithm](../foreign-source.md), cover the upstream test cases that its contract admits.
- Check domain conditions at the operation that owns them, with the findings of a missed one and the operation's own overflow.
- For a [reused buffer](../../optimization/reuse.md#decide), repeat a call after a larger, a smaller and a failed one, and inside a callback where one is permitted. Require the result of the call run alone.
- For [static errors](../convention.md#static-errors), combine independent faults with a check that one of them blocks. Assert the full ordered findings and that no live operation ran.

## Expectations

Derive each expectation independently of the code under test, by hand, from a closed form, from an invariant or conservation law, or from a published reference. Compare a floating-point result with it within a stated tolerance, never by deep equality. Compare two runs of one calculation, or a pure optimization against its unoptimized baseline, with exact value or `Object.is` bit identity where the algebra is unchanged.

## Work-count guards

For each optimization, exercise the path the consumer uses. Check the result and ordered findings together with a deterministic upper bound on work. Derive the bound from the input and the requested result. Check that restoring the unnecessary work would exceed the bound and that a cheaper algorithm could still pass.

Count reads, probes, evaluations, cache hits or allocated bytes at an existing boundary, such as a getter or typed reader. Never replace the operation with a test implementation or judge its cost by elapsed time. Never widen a tolerance, raise a timeout or weaken a gate to pass an optimization test.

Where the operation selects inputs, check which ones it visits and how often. Require zero executions of work the operation must skip and a positive count after a change that requires it. For [reuse](../../optimization/reuse.md#test), count recomputations across requests and edits.

When the guarantee concerns growth or cost depends on input shape, check the bound at N and 2N. Compare shapes that affect cost, such as balanced and skewed trees or distinct and tied keys. Hold output size fixed where possible. Count extra visits, depth and temporary storage separately from the work of producing the output.

For [pending work](../../optimization/work.md#pending-work), stall or fail a consumer and complete requests out of order. Check peak live bytes and handles, buffer lifetime and publication order. Where one request can supersede another, do so with and without a remaining reader. Count stages started after cancellation and require no stale publication.

When a prepared reader is sampled over time, require no preparation, no solving and the values of a fresh read. Sample a late instant first, forward, backward, repeatedly, shuffled and interleaved between readers, at several frame rates and on both sides of each seam.

## Suites

Put each suite beside its source as `<owner>.test.ts` or `<owner>.test.tsx`, with `assert` from `node:assert/strict` and the comparison helpers of `@automovie/config`. Assert the result that a helper returns.

Build inputs in memory from typed declarations. Where an operation needs real files, use a temporary folder outside the checkout and remove it in `finally`. Keep fixtures that several suites share in the package's `src/internal/test/`. Never put a fixture choice, a counter or another test-only parameter into production code.

Replace a module only at a process or external boundary. Call `vi.mock` and its kin in the test file itself under the name `vi`.

In a slow suite, separate the cost of preparing inputs and checking results from the cost of the operation. When reducing a case, preserve the triggering conditions, the interval it covers and each assertion that catches a defect. When replacing a failed or unfinished case, keep it open until its replacement verifies the same guarantees.

Keep suites and `src/internal/test/` out of what the package builds.
