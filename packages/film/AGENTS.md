# Film

`@automovie/film` owns what the audience sees and hears across the edit: frame clocks, edit layout, cameras, visibility, attention, lighting, exposure, build-up, sound, lip-sync, take admission and delivery plans (interval, frame and occurrence selection, resampling, timing and admission policy). Staged action belongs to `@automovie/kinematics`, drawing to `@automovie/render`, format encoding/decoding and export loss measurement to `@automovie/exchange` (existing glTF encoding helpers under `src/internal/delivery/` are transitional pending Wave 2 extraction), and sessions and stores to `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Frame an action, cut a shot, place sound, plan delivery or test any of these | [Film composition](.agents/skills/composition/SKILL.md) |

Frame, light, cut and sound [every subject](.agents/skills/contracts/clauses.md#no-subject-knowledge) from the declarations and the compiled motion. Never add a camera rule, light, cue or option for one action or scene, such as an offset for one fight or a footstep found by a joint's name.

- [Calculate as little as the picture and the sound need](../../.agents/skills/optimization/work.md#method). Follow the declared path, framing, light and cue, and calculate only what decides what is seen and heard, such as visibility. Give the falloff of light and the sound of a room by the simplest standard method.
- When a shot is wrong, correct the general rule of visibility, framing, attention or timing, or name in a finding the declaration that is missing.
- In shipped source, import implementation code only from the public roots of `@automovie/kinematics`, `@automovie/physics` and `@automovie/geometry`, and no `node:` module or `three`. `@automovie/compiler` injects its contracts.
