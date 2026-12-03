# Human

`@automovie/human` owns the canonical skeleton, joint placements, contact profile, polygon display input, F1 skin and typia schemas. Shared operations and their tests belong to `engine`, and drawing the body to `render`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Code

Author anatomical nodes and frames here, under the [Human skill](../../.agents/skills/human/SKILL.md). Keep construction and capture helpers out of the public entry, and `src/capture` and `src/executable` out of the published package; `test_human_sdk_boundary` checks the entry. [Construction](../../.agents/skills/human/construction.md#body-construction)

## Verify

Run the affected `test_human_` cases. After changing the canonical body, re-record the stored bodies with `pnpm --filter @automovie/test fixtures` and run the affected `test_motions_` cases. [Verification](../../.agents/skills/human/verification.md) · [Inspection commands](docs/inspection.md#commands) · [Selectors](docs/inspection.md) · [Testing](../../.agents/skills/development/testing.md)

## Joint campaign

For [Campaign #3151](https://github.com/samchon/automovie/issues/3151), stay in the designated checkout and use tracked inspection tools. Compare with the local [Campaign 2 assembly](https://github.com/samchon/automovie/issues/3150) in its accepted pose and its [Phase 2.5 curves](https://github.com/samchon/automovie/issues/3197).
