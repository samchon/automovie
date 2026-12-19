# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportedWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays the helped person in a supported walk, composing the two-arm drape goals with a straight walk through the mutual support-walk family; `src/internal/coupled-choreography/playSupportedWalk.ts#playSupportedWalk` builds the `Reach.both` drape arms and calls `performSupportWalk`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playSupportedWalk` helper only wraps each helper's `supportWalkDrape` goal in an arm stage and passes the cast, duration and limbs to `src/internal/coupled-choreography/performSupportWalk.ts#performSupportWalk`. The Motion compiler solves the drape, walk and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.supportedWalk` keeps its promise: Motion template. It plays the helped person in a supported walk, composing the two-arm drape goals with a straight walk through the mutual support-walk family; `src/internal/coupled-choreography/playSupportedWalk.ts#playSupportedWalk` builds the `Reach.both` drape arms and calls `performSupportWalk`. The namespace SDK cases in `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) and `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-toast-mimed, social-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
