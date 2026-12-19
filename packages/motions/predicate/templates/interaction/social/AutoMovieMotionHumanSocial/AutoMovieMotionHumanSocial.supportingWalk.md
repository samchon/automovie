# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportingWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one helper in a supported walk, composing a `Meeting.link` hold pair (wrist grip and back palm) with a straight walk through the mutual support-walk family; `src/internal/coupled-choreography/playSupportingWalk.ts#playSupportingWalk` builds the link operand and calls `performSupportWalk`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playSupportingWalk` helper only chooses the helper's cast names, side and literal holds from `src/internal/coupled-choreography/supportWalkHolds.ts#supportWalkHolds` and passes them to `performSupportWalk`. The Motion compiler solves the holds, walk and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.supportingWalk: Motion template. It plays one helper in a supported walk, composing a `Meeting.link` hold pair (wrist grip and back palm) with a straight walk through the mutual support-walk family; `src/internal/coupled-choreography/playSupportingWalk.ts#playSupportingWalk` builds the link operand and calls `performSupportWalk`. The feature case `social-support-walk` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` plays `supportingWalk` for `b` on the helped person's left and `c` on the right, 0.5 m to each side, as `AutoMovieMotionHumanSocial.supportWalk()` casts it. It requires each helper's `drape` to come no later than that helper's `walk`. It does not read the wrist grip, the palm on the back or the pace.
