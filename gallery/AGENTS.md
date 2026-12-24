# Gallery

`@automovie/gallery` owns the catalogs of scenes, archetypes and motions, the playground compositions, and the baked takes with their verdicts for `@automovie/website` and `@automovie/test`. Pages, static export and bake orchestration belong to `website/`.

| Task | Skill |
| --- | --- |
| Write a scene, set its status or bind package exports, bodies and saved names | [Scenes](.agents/skills/scenes/SKILL.md) |
| Request, store, judge or profile a take | [Takes](.agents/skills/takes/SKILL.md) |

Compute no measure, pose or correction here, such as a distance or a contact force, to make a scene pass, and never ask a package for a feature that one scene needs. Send the owner the [smallest failing take](.agents/skills/scenes/SKILL.md#the-specification-survives-a-failure) and name the general capability it lacks.

- Outside tests, confine `node:` imports to `src/checks/`. The other folders bundle into browser pages.
- After changing scenes or how takes are judged, read the gallery bake and the verdicts in the pull request's [website workflow](../.github/workflows/website.yml).
