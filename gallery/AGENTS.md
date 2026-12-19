# Gallery

`@automovie/gallery` is the private workspace package that owns the shared scene catalog, archetype registry, motion inventory, playground compositions, take computation pipeline, baked take codec and scene checks consumed by `@automovie/website` and `@automovie/test`. Product behavior belongs to `packages/*`, and pages, static export and bake orchestration belong to `website/`.

| Task | Skill |
| --- | --- |
| Write a scene, set its status or bind package exports, bodies and saved names | [Scenes](.agents/skills/scenes/SKILL.md) |
| Compute, reuse or store a take | [Takes](.agents/skills/takes/SKILL.md) |
| Judge played takes or profile scenes | [Scene checks](.agents/skills/checks/SKILL.md) |

## Catalogs and checks

Add a scene study under `src/scenes/data/` and list it in `src/scenes/SCENES.ts`. Add a new archetype producer's stable ID to `src/archetypes/ArchetypeRegistry.ts`.

Never edit `src/archetypes/ArchetypeFamilyExports.generated.ts` by hand. Refresh it with `pnpm --filter @automovie/website generate:archetype-family-exports` after changing `@automovie/archetypes` exports.

`src/checks/sceneChecks.ts` defines the played scenes and contact checks shared by `website`'s `bake` and `scenes` scripts so a take baked from the same inputs is judged once by the same code. Register a reader there for [every take of a new playing scene](.agents/skills/checks/SKILL.md#takes-no-check-reads).

Keep `node:` imports confined to `src/checks/`. The remaining folders bundle into browser pages. `BakedTake` handles uncompressed `AMT1` and `AMT2` delta-encoded frames only, leaving compression to callers.

## Verify

Run `pnpm test <path>` from this folder or `pnpm --filter @automovie/gallery test <path>` from the root. Run the full-scene simulations with `pnpm test:cases -t <name>` or `pnpm --filter @automovie/gallery test:cases <path>`; CI runs them in the `test-run` `cases` job. After changing scenes or checks, verify the gallery bake and scene checks in the pull request's [website workflow](../.github/workflows/website.yml). Check coverage and the timing report in [CI](../.agents/skills/development/testing/running.md#ci).
