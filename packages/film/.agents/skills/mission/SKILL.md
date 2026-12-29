---
name: mission
description: Defines film ownership, exclusions, target boundaries, import layering and cost strategy.
---

# Film mission

`@automovie/film` owns what the audience sees and hears across the edit.

## Ownership and exclusions

- Edit: frame clocks, edit layout, take admission and delivery plans selecting intervals, frames and occurrences and setting resampling, timing and admission policy.
- Picture: cameras, visibility, attention, lighting, exposure and build-up.
- Sound: the mix, broadcast loudness targets and lip-sync.

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/kinematics` | Staged action, resolved-frame evaluation and body motion queries |
| `@automovie/physics` | Continuous clearance and swept-obstacle distance |
| `@automovie/render` | Drawing, GPU morph texture layout, semantic masks and surface detail planning |
| `@automovie/render`, `@automovie/geometry` | Particle billboarding and effect mesh tessellation |
| `@automovie/exchange` | Format encoding, decoding and export loss measurement |
| `@automovie/compiler` | Sessions and stores |

## Boundaries and targets

- Frame, light, cut and sound every subject from declarations and compiled motion. Never add a camera rule, light, cue or option for one action or scene, such as an offset for one fight or a footstep found by a joint's name.
- When a shot is wrong, correct the general rule of visibility, framing, attention or timing, or name the missing declaration in a finding.
- Distinguish target parity from verified capability: film tone-curve and film-look math must match `@automovie/render` shaders, and parity stays unverified until tested against the shader path.
- In shipped source, import implementation code only from the public roots of `@automovie/kinematics`, `@automovie/physics` and `@automovie/geometry`, and never import or dynamically load `node:` or `three`. Add no pass-through facade over `@automovie/geometry`. `@automovie/compiler` injects its contracts.

## Algorithmic strategy

- Derive [demand](../../../../../.agents/skills/optimization/work.md#demand) from the declared path, framing, light and cues. Evaluate only shots, layers, alternatives, events and intervals affecting the picture, sound or checks.
- Use the simplest light falloff and room response that reproduce the requested effects.
- Reuse Kinematics readers, staging projections and room responses across shots and chunks. Keep preparation within its plan or mix. Read indexed events directly without reconstructing frames or serializing scenes.
- After an edit, recompute only affected shots, alternatives, intervals and sound tails. [Verify](../composition/SKILL.md#verify) take reuse and kernel preparation.
