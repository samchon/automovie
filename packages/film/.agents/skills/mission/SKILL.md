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

- Frame, light, cut and sound every subject under [no subject knowledge](../contracts/clauses.md#ownership-and-demand) from declarations and compiled motion. Never add a camera rule, light, cue or option for one action or scene, such as an offset for one fight or a footstep found by a joint's name.
- When a shot is wrong, correct the general rule of visibility, framing, attention or timing, or name the missing declaration in a finding.
- Distinguish target parity from verified capability: film tone-curve and film-look math must match `@automovie/render` shaders, and parity stays unverified until tested against the shader path.
- In shipped source, import implementation code only from the public roots of `@automovie/kinematics`, `@automovie/physics` and `@automovie/geometry`, and never import or dynamically load `node:` or `three`. Add no pass-through facade over `@automovie/geometry`. `@automovie/compiler` injects its contracts.

## Algorithmic strategy

- [Calculate as little as the picture and the sound need](../../../../../.agents/skills/optimization/work.md#method). Follow the declared path, framing, light and cue, and calculate only what decides what is seen and heard, such as visibility. Give light falloff and room sound by the simplest standard method.
- Compute frame clocks in exact rational arithmetic and round to display seconds last, prepare shared filter and band kernels once per request, and replay saved takes when bytes, anchor and replay inputs match.
- After a local edit, recompute only affected shots, intervals and sound tails, and verify counts under [Film composition](../composition/SKILL.md#verify) and [measurement rules](../../../../../.agents/skills/optimization/measurement.md#judge-the-change).
