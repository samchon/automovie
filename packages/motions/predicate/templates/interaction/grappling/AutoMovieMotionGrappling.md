# src/templates/interaction/grappling/AutoMovieMotionGrappling.ts#AutoMovieMotionGrappling.hold

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Several ends take hold together. `gripped` calls `AutoMovieMotionContact.hold` for each of them and `AutoMovieMotionClosing.close` for the members that close behind it. Returns are `AutoMovieMotionReach.bring`.

All ends arrive at `contact`, and all members have closed at `closed`. Both moments count authored durations, so one drawn time serves every end.

With `lasts` as `null` the grips stay open, and neither `leaves` nor `end` nor a return exists. The author states which end takes which part of a person or a load. Resistance and leverage are not worked out here.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

