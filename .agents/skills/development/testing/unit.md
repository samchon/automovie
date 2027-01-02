# Unit tests

## What to test

Test each package guarantee on the smallest input that exercises it, even across package calls. Exclude whole scenes and whole people. Reproduce scene defects at the responsible operation.

Write no test for a constant, table, preset, static switch or trivial getter, copy, formatter or wrapper of up to 15 lines. Never assert only existence or type, repeat the implementation's formula or echo a fixture. Test small private helpers through their callers.

Start no host process or GPU rendering in a unit test.

## Regression tests

For each guarantee a change adds, repairs or risks, keep a test that proves it now and catches a specific future failure, reusing existing cases that do both. Assert all relevant results, boundaries, ordered findings, state transitions and side effects that expose the failure to the caller while leaving implementation choices open. For a [repair](../repair.md#verification), confirm the test catches the original defect.

## Cases

Cover distinct decisions, boundaries and interactions. Omit redundant combinations of independent inputs when one case can check each guarantee separately.

- Test rig readers on small rigs with contrasting proportions and joint hierarchies.
- For a [ported algorithm](../foreign-source.md), cover the upstream test cases that its contract admits.
- At the owning operation, check domain conditions, its own overflow and the findings for each violation.
- For a [reused buffer](../../optimization/reuse.md#decide), repeat a call after a larger, a smaller and a failed one, and inside a callback where one is permitted. Require the result of the call run alone.
- For [static errors](../convention.md#static-errors), combine independent faults and include a check whose prerequisite one fault invalidates. Assert the full ordered findings and verify that no live operation ran.

## Expectations

Never weaken tests, stated tolerances, lint rules or quality gates to pass a check, including in CI workflows. Correct an unjustified test threshold only against an [independently established tolerance](../../optimization/solving.md#tolerance). Keep the regression inputs and independent assertions.

Derive expectations independently by hand, from a closed form, invariant or conservation law, or from a published reference. Check approximation error against the tolerance, never by deep equality. Check the required quality in the final result.

For spatial approximations, test errors just below, at and just above each limit. Check equivalent orientations, invariance under a common translation and zero reference sizes. Show a nonzero error within tolerance and [count the work saved](#work-count-guards) on the same input.

Require exact agreement for exact contracts, repeated runs and unchanged calculations, including after skips, reuse, repacking or stage moves. Compare unchanged floating-point results with `Object.is`.

## Work-count guards

Test each optimization through the consumer. Check the result, ordered findings and a deterministic upper bound on work derived from the input and requested result. Run the unoptimized path as a control and require it to exceed the bound. Allow cheaper algorithms.

Count reads, probes, evaluations, cache hits or allocated bytes at an existing boundary. Never substitute a test implementation, judge cost by elapsed time or raise a timeout to pass.

On the first call, count method selection and each alternative's preparation separately. Count visits per input. Require zero work exclusive to skipped inputs and unselected methods, including on early returns. Vary the request, model or context to require the skipped work and verify it runs, including for validation.

For [reuse](../../optimization/reuse.md#test), count recomputations across requests and edits.

For growth guarantees or shape-dependent costs, check the bound at N and 2N across contrasting input shapes with output size held fixed where possible. Count extra visits, depth and temporary storage separately from the work of producing the output.

For pending work, stall or fail a consumer and complete requests out of order. Check peak live bytes and handles, buffer lifetime and publication order. Where one request can supersede another, do so with and without a remaining reader. Count stages started after cancellation and require no stale publication.

For animation, verify position and orientation at arrival, relative placement throughout a hold and continuity on release. Include a moving anchor, a cut and a referenced subject whose own motion must stay unchanged. Count work from a cold request and require zero implicit physical calculations.

When sampling a prepared reader over time, compare it with a fresh reader at several frame rates and on both sides of each seam. Start with a late instant. Sample in forward, reverse and shuffled order, repeat samples and interleave readers. Require zero preparation, solution searches, solves and integrations during reads.

## Suites

Put each suite beside its source as `<owner>.test.ts` or `<owner>.test.tsx`, with `assert` from `node:assert/strict` and the comparison helpers of `@automovie/config`. Assert the result a helper returns.

Build inputs in memory from typed declarations. Only when an operation requires real files, have the test process create them in its own temporary folder outside the checkout and remove that folder in `finally`.

Keep fixture data and builders shared by several suites in the package's `src/internal/test/`. Never put a fixture choice, a counter or another test-only parameter into production code.

Replace a module only at a process or external boundary. Call `vi.mock` and related mocking functions in the test file itself under the name `vi`.

In a slow suite, separate the cost of preparing inputs and checking results from the cost of the operation. Preserve triggers, covered intervals and assertions that catch defects when reducing a case. Keep a failed or unfinished case open until its replacement verifies the same guarantees.

Keep suites and `src/internal/test/` out of what the package builds.
