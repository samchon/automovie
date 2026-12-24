# Film

`@automovie/film` owns what the audience sees and hears across the edit: frame clocks, edit layout, cameras, visibility, attention, lighting, build-up, film passes, sound, lip-sync, take admission and delivery plans. Staged action belongs to `@automovie/kinematics`. Drawing belongs to `@automovie/render`. Session state and lazy family registration belong to `@automovie/compiler`.

Hold every operation that reads a staged subject to the [general engine](.agents/skills/contracts/clauses.md#no-subject-knowledge).

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Frame an action, manage optics and occlusion, cut a shot, place sound or plan delivery | [Film composition](.agents/skills/composition/SKILL.md) |
| Verify frame-clock arithmetic, visibility, sound sync, take admission and measured cost | [Verification](.agents/skills/verification/SKILL.md) |
| Certify binary64 signs, enclosures or roots | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
