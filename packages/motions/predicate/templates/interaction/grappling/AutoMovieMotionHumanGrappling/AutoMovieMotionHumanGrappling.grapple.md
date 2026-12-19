# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.grapple

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It casts a paired grappling scene with an agreed role clock, body posture cues, optional shared palm contact reach and contact phases, then prepares the composition through `AutoMovieMotionHumanAuthoring.prepareResult` and `compileHumanComposition`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Its local helpers only assemble declarations: `rehearsedGrapple` selects default blocking data, `grappleMeet` calls `Meeting.share` and renames the responder frame to receiver, `grappleStage` splits the authored duration into fixed phase lengths, and `grappleSettle`/`grappleLanding` choose literal trunk or `Base.lieDown` operations. `GRAPPLE_SECONDS` is the authored duration table; no pose, path or contact is computed in the template, and the Motion compiler solves the declared parts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGrappling.grapple: Motion template. It casts a paired grappling scene with an agreed role clock, body posture cues, optional shared palm contact reach and contact phases, then prepares the composition through `AutoMovieMotionHumanAuthoring.prepareResult` and `compileHumanComposition`. The concrete case `grapple-stage-back` in `packages/motions/src/executable/cases/grappleCases.ts` exercises `AutoMovieMotionHumanGrappling.grapple` through the public motion composition.
