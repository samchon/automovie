# Film

`@automovie/film` owns what the audience sees and hears across the edit: frame clocks, edit layout, cameras, visibility, attention, lighting, build-up, film passes, sound, lip-sync, take admission and delivery plans. Staged action belongs to `@automovie/kinematics`. Drawing belongs to `@automovie/render`. Session state and lazy family registration belong to `@automovie/compiler`.

Hold every operation that reads a staged subject to the [general engine](.agents/skills/contracts/clauses.md#no-subject-knowledge).

In shipped source, import implementation code only from the public roots of `@automovie/kinematics`, `@automovie/physics`, `@automovie/geometry` and `@automovie/human`, and no `node:` module or `three`. Of the packages that calculate, this one alone imports `human`. The compiler imports `human` only to install its queries and check its prepared skins. The compiler reaches this package through the registration and read contracts of `interface` that it injects. Never import `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Frame an action, manage optics and occlusion, cut a shot, place sound or plan delivery | [Film composition](.agents/skills/composition/SKILL.md) |
| Verify frame-clock arithmetic, visibility, sound sync, take admission and measured cost | [Verification](.agents/skills/verification/SKILL.md) |
| Certify binary64 signs, enclosures or roots | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
