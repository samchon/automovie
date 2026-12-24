# Film

`@automovie/film` owns what the audience sees and hears across the edit: frame clocks, edit layout, cameras, visibility, attention, lighting, build-up, film passes, sound, lip-sync, take admission and delivery plans. Staged action belongs to `@automovie/kinematics`, drawing to `@automovie/render`, and sessions and stores to `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Frame an action, cut a shot, place sound, plan delivery or test any of these | [Film composition](.agents/skills/composition/SKILL.md) |

- Hold every operation that reads a staged subject to the [general engine](.agents/skills/contracts/clauses.md#no-subject-knowledge).
- In shipped source, import implementation code only from the public roots of `@automovie/kinematics`, `@automovie/physics`, `@automovie/geometry` and `@automovie/human`, and no `node:` module or `three`. Never import `@automovie/compiler`, which injects its contracts.
