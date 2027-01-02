# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.still

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`still` resolves `stood` through `sharedMoment` when stated and calls public `AutoMovieMotionContact.bear` with the four heel and toe-pad ends from `foothold` and `UNSTATED` pose. Each end is one public relation with authored `foothold.HOLDS` direction bounds and frame references; the optional legacy `balanced` field is ignored, so no balance or support measure or weight simulation is emitted. The compiler reads the group through `readStaging` and Kinematics resolves the relations in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.into

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`into` builds one public `AutoMovieMotionPassage.course` from `stanceWays.into` in `src/internal/whole-body/stanceWays.ts`. Authored foot places, first foot, lift, seconds, final hips and chest and optional arms become beats and contacts through `beatsOf` and `footing`; symbolic `sized.times(..., 0.5)` declares the halfway place, `sharedNumber` names deferred shifts, and `foothold.HOLDS` bounds come from authored directions. The helper's legacy balance arrays are not forwarded to the course, and no contact search or local numeric evaluation occurs. The compiler and Kinematics read it through `readStaging` and `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.step

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`step` builds one public `AutoMovieMotionPassage.course` from `stanceWays.step` in `src/internal/whole-body/stanceWays.ts`; authored side, place, durations, lift, sinks, shares, opening/until and stance data become beats and contacts through symbolic `sum({ factor: 0.5 })` terms, `hipsOver` and `between` frame member weights, with `sharedNumber` naming draws. No balance or support measure is forwarded to the course and no contact search or numeric evaluation is performed. The compiler reads the group through `readStaging` and Kinematics resolves it through `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.tap

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`tap` composes public `AutoMovieMotionPassage.course`, `AutoMovieMotionPassage.repeat` and a return course on one clock from authored side, `with`, count, overlap, rests and cycle, lift and stance; `numbered` adds alias instants only. Symbolic `sum` terms declare cycle plus rests and the half-cycle share, `between` member weights state the authored `heelShare` and complement, and `spreadsOf` and `bounded` provide fixed joint spread data. The legacy `balanced` field is not forwarded; no balance or support measure, contact search or numeric evaluation is present. The compiler and Kinematics read the declarations through `readStaging` and `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

