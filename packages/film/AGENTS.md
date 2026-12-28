# Film

`@automovie/film` owns what the audience sees and hears across the edit.

- Edit: frame clocks, edit layout, take admission and delivery plans, which select intervals, frames and occurrences and set resampling, timing and admission policy
- Picture: cameras, visibility, attention, lighting, exposure and build-up
- Sound: the mix, broadcast loudness targets and lip-sync

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/kinematics` | Staged action, resolved-frame evaluation and body motion queries |
| `@automovie/physics` | Continuous clearance and swept-obstacle distance |
| `@automovie/render` | Drawing, GPU morph texture layout, semantic masks and surface detail planning |
| `@automovie/render`, `@automovie/geometry` | Particle billboarding and effect mesh tessellation |
| `@automovie/exchange` | Format encoding, decoding and export loss measurement |
| `@automovie/compiler` | Sessions and stores |

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Frame an action, cut a shot, place sound, plan delivery or test any of these | [Film composition](.agents/skills/composition/SKILL.md) |

Frame, light, cut and sound [every subject](.agents/skills/contracts/clauses.md#no-subject-knowledge) from the declarations and the compiled motion. Never add a camera rule, light, cue or option for one action or scene, such as an offset for one fight or a footstep found by a joint's name.

- [Calculate as little as the picture and the sound need](../../.agents/skills/optimization/work.md#method). Follow the declared path, framing, light and cue, and calculate only what decides what is seen and heard, such as visibility. Give the falloff of light and the sound of a room by the simplest standard method.
- When a shot is wrong, correct the general rule of visibility, framing, attention or timing, or name in a finding the declaration that is missing.
- In shipped source, import implementation code only from the public roots of `@automovie/kinematics`, `@automovie/physics` and `@automovie/geometry`, and never import or dynamically load a `node:` module or `three`. Add no pass-through facade over `@automovie/geometry`. `@automovie/compiler` injects its contracts.
