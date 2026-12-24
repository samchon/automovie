# Gallery

`@automovie/gallery` owns the shared scene catalog, archetype registry, motion inventory, playground compositions, baked take codec and scene checks for `@automovie/website` and `@automovie/test`. Product behavior belongs to `packages/*`. Pages, static export and bake orchestration belong to `website/`.

It composes declarations and requests takes and checks through the compiler SDK, and computes no physical or geometric measure itself. When the compiler lacks a calculation, add it there in general form or report it to its owner. Never make it here.

| Task | Skill |
| --- | --- |
| Write a scene, set its status or bind package exports, bodies and saved names | [Scenes](.agents/skills/scenes/SKILL.md) |
| Request, sample, store, judge or profile a take | [Takes](.agents/skills/takes/SKILL.md) |

Outside tests, confine `node:` imports to `src/checks/`. The other folders bundle into browser pages.

After changing scenes or checks, check the gallery bake and scene checks in the pull request's [website workflow](../.github/workflows/website.yml).
