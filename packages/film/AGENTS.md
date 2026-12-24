# Film

`@automovie/film` owns what the audience sees and hears across the edit: rational frame clocks, edit layout, camera placement and optics, visibility and occlusion, attention and lighting, build-up, film pass plans and semantic masks, sound planning, synthesis, propagation, mastering and lip-sync, take admission and delivery plans. Staged action belongs to `@automovie/kinematics`. Drawing belongs to `@automovie/render`. Session state and lazy family registration belong to `@automovie/compiler`.

Hold every operation that reads a staged subject to the rules of the [general engine](../../.agents/skills/project/SKILL.md#general-engine). [Read from the declarations](.agents/skills/contracts/clauses.md#no-subject-knowledge) which feature carries an action, which contact sounds and which mouth speaks. Never find them by a joint's name or recognize an action from a pose.

Import implementation code only through the public roots of `@automovie/geometry`, `@automovie/human`, `@automovie/kinematics` and `@automovie/physics`, under the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Frame an action, manage optics and occlusion, cut a shot, place sound or plan delivery | [Film composition](.agents/skills/composition/SKILL.md) |
| Verify frame-clock arithmetic, visibility, sound sync, take admission and measured cost | [Verification](.agents/skills/verification/SKILL.md) |
| Certify binary64 signs, enclosures or roots | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
