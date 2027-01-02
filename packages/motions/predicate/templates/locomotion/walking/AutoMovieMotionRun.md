# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.run

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`run` delegates to `runHelpers.parts` in `src/internal/locomotion/runHelpers.ts`, which turns the authored strides, sides, `first`, `by`, form values, trunk, swings, heels and stance into beats and contacts on one public `AutoMovieMotionPassage.course`. `sharedNumber` names deferred places and turns, symbolic `sum` nodes declare half and additive shifts, `sized` builds author-time share declarations, and `foothold` states foot contacts. No height, weight, gravity solve or balance is computed; the air and mid beats use authored durations and declared factors, and no `balanced` list is forwarded to the course. The compiler reads the course through `readStaging` and Kinematics resolves it in `packages/kinematics/src/internal/staging-reading/readSources.ts` and `packages/kinematics/src/internal/leg-solving/playSteps.ts`.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionRun.ts#AutoMovieMotionRun.runAndStop

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`runAndStop` uses `runHelpers.parts` and `halted(stops)` in `src/internal/locomotion/runHelpers.ts` to append the authored stop beats and contacts (`slows`, `closes`, `stands`) on the same public `AutoMovieMotionPassage.course`; it destructures only beats and contacts from `halted`, so the legacy balance data inside that helper result is not emitted. `halt` durations and height, authored form and steps, heel and arm transitions pass unchanged; no local arithmetic or weight/balance solve is present. The compiler reads the course through `readStaging` and Kinematics resolves it in `packages/kinematics/src/internal/staging-reading/readSources.ts` and `playSteps.ts`.

- satisfied: true

