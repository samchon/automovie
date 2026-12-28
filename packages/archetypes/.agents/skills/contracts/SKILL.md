---
name: contracts
description: Tests archetype declarations and compositions.
---

Check [models](models.md) or [environments](environments.md) by source directory and verify [catalog coverage](catalog.md).

Use the public SDK. Test callbacks through consumers. Derive fit, motion and passage independently. Check numerical tolerances, finding order, kinds and paths. Require controls to fail for the specified fault. For impossible requests, verify the nearest result and offending input. Explain missing results.

Vary options alone and together. Test nominal sizes, extremes, omissions and valid explicit zeros. Repeat and vary seeds. Fixing one input must preserve unrelated draws.

In this repository, group statements by source in `predicate/models/` or `predicate/environments/`. Use a file-qualified H1 per public function or interface method. Give each clause a `## @evidence` section with its address. Cite implementation paths, tests and measurements. Check all `pnpm evidence` pages against source, tests and callers using `--page`. End proven clauses with `- satisfied: true`. Otherwise name the gap, location and repair before `- satisfied: false`. Fix the source.
