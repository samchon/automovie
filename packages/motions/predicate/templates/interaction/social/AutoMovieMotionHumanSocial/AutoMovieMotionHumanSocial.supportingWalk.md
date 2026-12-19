# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportingWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one helper in a supported walk, composing a `Meeting.link` hold pair (wrist grip and back palm) with a straight walk through the mutual support-walk family; `src/internal/coupled-choreography/playSupportingWalk.ts#playSupportingWalk` builds the link operand and calls `performSupportWalk`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playSupportingWalk` helper only chooses the helper's cast names, side and literal holds from `src/internal/coupled-choreography/supportWalkHolds.ts#supportWalkHolds` and passes them to `performSupportWalk`. The Motion compiler solves the holds, walk and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.supportingWalk` keeps its promise: Motion template. It plays one helper in a supported walk, composing a `Meeting.link` hold pair (wrist grip and back palm) with a straight walk through the mutual support-walk family; `src/internal/coupled-choreography/playSupportingWalk.ts#playSupportingWalk` builds the link operand and calls `performSupportWalk`. The namespace SDK cases in `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) and `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-toast-mimed, social-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
