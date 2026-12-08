# Human

`@automovie/human` owns the canonical skeleton, joint placements, contact profile, polygon display input, F1 skin and typia schemas. Shared operations and their tests belong to `engine`, and drawing the body to `render`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Code

Author anatomical nodes and frames here under the [Human skill](../../.agents/skills/human/SKILL.md). Keep construction and capture helpers out of `src/index.ts`, which exports only `generation`, `lofting`, `schema`, `skeleton` and `typings`, and keep `src/capture` and `src/executable` excluded from `package.json`'s `files`. [Construction](../../.agents/skills/human/construction.md#body-construction)

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/human test <path>` from the root, and inspect visuals with `pnpm inspect` or `pnpm capture`. Verify canonical body changes in affected `packages/motions/src` unit suites. [Verification](../../.agents/skills/human/verification.md) · [Inspection commands](docs/inspection.md#commands) · [Selectors](docs/inspection.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)

## Joint campaign

For [Campaign #3151](https://github.com/samchon/automovie/issues/3151), stay in the designated checkout and use tracked inspection tools. Compare with the local [Campaign 2 assembly](https://github.com/samchon/automovie/issues/3150) in its accepted pose and its [Phase 2.5 curves](https://github.com/samchon/automovie/issues/3197).
