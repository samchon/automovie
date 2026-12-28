---
name: contracts
description: Defines what a model or environment must permit across authored variations.
---

# Archetype contracts

Read [Models](models.md) for every public function in `src/models/` and [Environments](environments.md) for every one in `src/environments/`. Check both the reusable declarations and what their compositions let the author do. Decide by the operation's published inputs and result. One file can offer both roles, and one operation can serve both. Check [catalog coverage](catalog.md) across the package.

## Write a test case

Test the promised use through the public SDK. Derive the expected fit, motion or passage independently from the requirement. Never copy declaration values or an old implementation's output. Compare numbers within a stated tolerance and findings in their order by kind and path. Include a wrong declaration, and check that the test rejects it for that fault. Exercise each option alone and in the combinations that change the use. Check nominal sizes, both ends, omitted inputs and explicit values including zero where meaningful. Repeat a seed, vary it, then fix one input and verify unrelated draws stay unchanged. For an impossible request check the nearest available result beside a finding that identifies the input. Explain any absence of a result.

## State the verdict

In this repository `evidence.config.ts` selects functions, including interface methods, outside test files. Group their statements by source under `predicate/models/` or `predicate/environments/`. Give each selected address its own H1, such as `# src/models/core/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.repeat`. For a callback, follow the implementation that consumes it and test the supplied behavior there. Give the catalog one `# AGENTS.md` in `predicate/catalog.md`.

Under each H1 answer every H2 of its page separately, for example `## @evidence .agents/skills/contracts/models.md#feature-promise-test`. Cite the source path through helpers, the test and what it measured. Explain which branches apply. End a section with `- satisfied: true` only when the entire clause holds. Otherwise identify the broken or unproven part, its location and the repair, and end with `- satisfied: false`.

Repair the source, never the wording. `pnpm evidence` reports up to 50 findings per page. Use `--page` for the rest. It cannot detect an incorrect verdict or a changed promise under the same address. Recheck the source, tests and callers at the revision under review.
