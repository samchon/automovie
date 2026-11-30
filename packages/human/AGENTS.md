# Human

## Build the body

`@automovie/human` owns the canonical skeleton, joint placements, contact profile, polygon display input, F1 skin and typia schemas. Author anatomical nodes and frames here. Add shared operations and their tests to `engine`. [Construction](../../.agents/skills/human/construction.md#body-construction) · [Package boundaries](../../.agents/skills/project/SKILL.md#packages).

Send the rest or posed body from `AutoMovieHumanCanonicalBody.display` to `AutoMovieRenderHumanPolygon.build`. Pass `{ profile: body.profile }` so the placed-scene collision check skips the pairs of the figure's own parts that its profile excludes. Use `REFLECTION` to place it in canonical world coordinates. Keep construction and capture helpers out of the public entry and exclude `src/capture` and `src/executable` from the package. `test_human_sdk_boundary` checks the entry.

## Inspect and verify

Follow the [Human skill](../../.agents/skills/human/SKILL.md) for research and polygon-man invariants. Inspect realistic skin in the viewer and captured stills. [Verification](../../.agents/skills/human/verification.md) · [Inspection commands](README.md#inspection) · [Selectors](docs/inspection.md).

Run affected `test_human_` cases. After changing the canonical body, re-record the stored bodies with `pnpm --filter @automovie/test fixtures` and run affected `test_motions_` cases. [Validation](../../.agents/skills/development/validation.md).

## Joint campaign

For [Campaign #3151](https://github.com/samchon/automovie/issues/3151), stay in the designated checkout and use tracked inspection tools. Compare with the local [Campaign 2 assembly](https://github.com/samchon/automovie/issues/3150) in its accepted pose and its [Phase 2.5 curves](https://github.com/samchon/automovie/issues/3197). Keep `AUTOMOVIE_TEMPLATE_VERSIONS.ts` out of campaign commits.
