# Film

`@automovie/film` owns what the audience sees and hears across the edit: rational frame clocks, edit layout, camera placement and optics, visibility and occlusion, attention and lighting, build-up, audio cue timing, take admission and delivery plans. Staged action belongs to `@automovie/kinematics`; drawing belongs to `@automovie/render`; session state and lazy query registration belong to `@automovie/compiler`.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [development workflow](../../.agents/skills/development/workflow.md). Import shared types from `@automovie/interface`. The compiler injects query registration and read operations. Never import its runtime. Import implementation code only through the public roots of `@automovie/geometry`, `@automovie/human`, `@automovie/kinematics`, `@automovie/physics`.

| Task | Skill |
| --- | --- |
| Frame an action, manage optics and occlusion, cut a take, place sound or plan delivery | [Film composition](.agents/skills/composition/SKILL.md) |
| Verify frame-clock arithmetic, visibility, sound sync, take admission and measured cost | [Verification](.agents/skills/verification/SKILL.md) |
| Certify binary64 signs, enclosures, roots or tolerances | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
| Skip unused shot work, reuse across edits or measure cost | [Optimization](../../.agents/skills/optimization/SKILL.md) |

Keep calculations deterministic. Take all inputs explicitly and leave reuse decisions to the compiler database. Trace each result to a caller and verify the method against its source and tests before changing it.

Run focused suites from the workspace root with `pnpm --filter @automovie/film test <path>`. Use the shared [type check](../../.agents/skills/development/testing/SKILL.md#type-checking).
