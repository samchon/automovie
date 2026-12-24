# Gallery

`@automovie/gallery` owns the shared scene catalog, archetype registry, motion inventory, playground compositions, baked take codec and scene checks for `@automovie/website` and `@automovie/test`. It composes declarations and requests takes and checks through the compiler SDK. It computes no physical or geometric measure itself. When the compiler lacks something, add it there in general form or report it to its owner. Never make a substitute, a copy or a workaround here, not even for a time. Product behavior belongs to `packages/*`. Pages, static export and bake orchestration belong to `website/`.

| Task | Skill |
| --- | --- |
| Write a scene, set its status or bind package exports, bodies and saved names | [Scenes](.agents/skills/scenes/SKILL.md) |
| Request, sample or store a take | [Takes](.agents/skills/takes/SKILL.md) |
| Judge played takes or profile scenes | [Scene checks](.agents/skills/checks/SKILL.md) |

Outside tests, confine `node:` imports to `src/checks/`. The other folders bundle into browser pages.

## Verify

Run affected unit suites and selected full-scene simulations (`test:cases`) under the [local run rules](../.agents/skills/development/testing/SKILL.md#local-runs). After changing scenes or checks, check the gallery bake and scene checks in the pull request's [website workflow](../.github/workflows/website.yml).
