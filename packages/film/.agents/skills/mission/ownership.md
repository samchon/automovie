# Assign film work

Keep these decisions in `@automovie/film`.

| Area | Decisions |
| --- | --- |
| Edit | Exact frame clocks, edit layout, shot cue timing and take admission |
| Delivery | Which intervals, frames and occurrences to deliver and which resampling, timing and admission policies apply |
| Picture | Cameras, visibility, attention, lighting, exposure and build-up |
| Sound | Mixing, broadcast loudness targets and lip-sync |

Leave these tasks to their owners.

| Owner | Tasks |
| --- | --- |
| `@automovie/kinematics` | Staged action, motion schedules, resolved-frame evaluation and body motion queries |
| `@automovie/physics` | Physical durations, continuous clearance and swept-obstacle distance |
| `@automovie/render` | Drawing, GPU morph texture layout, semantic masks and surface detail planning |
| `@automovie/render`, `@automovie/geometry` | Particle billboarding and effect mesh tessellation |
| `@automovie/exchange` | Encoding, decoding and measurement of export losses |
| `@automovie/compiler` | Binding SDK requests to shot inputs, sessions and stores |
