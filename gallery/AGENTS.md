# Gallery

`@automovie/gallery` owns the shared scene catalog, archetype registry, motion inventory, playground compositions, baked take codec and scene checks for `@automovie/website` and `@automovie/test`. It composes declarations and requests takes and checks through the [compiler SDK](../.agents/skills/project/SKILL.md#compiler-ownership). It computes no physical or geometric measure itself. Product behavior belongs to `packages/*`. Pages, static export and bake orchestration belong to `website/`.

| Task | Skill |
| --- | --- |
| Write a scene, set its status or bind package exports, bodies and saved names | [Scenes](.agents/skills/scenes/SKILL.md) |
| Request, sample or store a take | [Takes](.agents/skills/takes/SKILL.md) |
| Judge played takes or profile scenes | [Scene checks](.agents/skills/checks/SKILL.md) |

## Catalogs and checks

Add a scene study under `src/scenes/data/` and list it in `src/scenes/SCENES.ts`. Add a new archetype producer's stable ID to `src/archetypes/ArchetypeRegistry.ts`.

Never edit `src/archetypes/ArchetypeFamilyExports.generated.ts` by hand. Refresh it with `pnpm --filter @automovie/website generate:archetype-family-exports` after changing `@automovie/archetypes` exports.

`src/checks/sceneChecks.ts` defines the played scenes and contact checks shared by `website`'s `bake` and `scenes` scripts so a take baked from the same inputs is judged once by the same code. Register take readers there under [takes no check reads](.agents/skills/checks/SKILL.md#takes-no-check-reads).

Keep `node:` imports confined to `src/checks/`. The remaining folders bundle into browser pages.

## Baked takes

`BakedTake` handles uncompressed `AMT1` and `AMT2` delta-encoded frames only, leaving compression to callers.

## Verify

Run affected unit suites and selected full-scene simulations (`test:cases`) under the [local run rules](../.agents/skills/development/testing/running.md#local-runs). After changing scenes or checks, verify the gallery bake and scene checks in the pull request's [website workflow](../.github/workflows/website.yml). Check coverage and the timing report in [CI](../.agents/skills/development/testing/running.md#ci).
