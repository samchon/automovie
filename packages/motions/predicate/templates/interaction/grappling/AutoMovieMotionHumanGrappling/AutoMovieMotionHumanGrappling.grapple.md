# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.grapple

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It casts a paired grappling scene with an agreed role clock, body posture cues, optional shared palm contact reach and contact phases, then prepares the composition through `AutoMovieMotionHumanAuthoring.prepareResult` and `compileHumanComposition`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Its local helpers only assemble declarations: `rehearsedGrapple` selects default blocking data, `grappleMeet` calls `Meeting.share` and renames the responder frame to receiver, `grappleStage` splits the authored duration into fixed phase lengths, and `grappleSettle`/`grappleLanding` choose literal trunk or `Base.lieDown` operations. `GRAPPLE_SECONDS` is the authored duration table; no pose, path or contact is computed in the template, and the Motion compiler solves the declared parts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanGrappling.grapple` keeps its promise: Motion template. It casts a paired grappling scene with an agreed role clock, body posture cues, optional shared palm contact reach and contact phases, then prepares the composition through `AutoMovieMotionHumanAuthoring.prepareResult` and `compileHumanComposition`. The namespace SDK cases in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` (grappling-headlock-from-behind, grappling-restrain, grappling-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
