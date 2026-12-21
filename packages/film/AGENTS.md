# Film

`@automovie/film` owns what the audience sees and hears across the edit: rational frame clocks, edit layout, camera placement and optics, visibility and occlusion, attention and lighting, build-up, audio cue timing, take admission and delivery plans. Staged action belongs to `@automovie/kinematics`; drawing belongs to `@automovie/render`; session state and lazy family registration belong to `@automovie/compiler`.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership), the [package boundaries](../../.agents/skills/project/SKILL.md#packages) and the [development workflow](../../.agents/skills/development/workflow.md). Import implementation code only through the public roots of `@automovie/geometry`, `@automovie/human`, `@automovie/kinematics` and `@automovie/physics`.

| Task | Skill |
| --- | --- |
| Frame an action, manage optics and occlusion, cut a take, place sound or plan delivery | [Film composition](.agents/skills/composition/SKILL.md) |
| Verify frame-clock arithmetic, visibility, sound sync, take admission and measured cost | [Verification](.agents/skills/verification/SKILL.md) |
| Certify binary64 signs, enclosures, roots or tolerances | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
| Skip unused shot work or measure cost | [Optimization](../../.agents/skills/optimization/SKILL.md) |

Follow the [order rule](../../.agents/skills/optimization/work.md#order), [evidence](../../.agents/skills/project/SKILL.md#evidence) and [repair](../../.agents/skills/development/repair.md#before-editing) for every calculation.

Run focused suites under the [local run rules](../../.agents/skills/development/testing/running.md#local-runs). Use the [test ttsc watch](../../.agents/skills/development/testing/SKILL.md#type-checking).
