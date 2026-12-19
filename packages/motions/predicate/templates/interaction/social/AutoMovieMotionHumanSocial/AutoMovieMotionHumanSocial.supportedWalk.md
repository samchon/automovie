# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportedWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays the helped person in a supported walk, composing the two-arm drape goals with a straight walk through the mutual support-walk family; `src/internal/coupled-choreography/playSupportedWalk.ts#playSupportedWalk` builds the `Reach.both` drape arms and calls `performSupportWalk`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playSupportedWalk` helper only wraps each helper's `supportWalkDrape` goal in an arm stage and passes the cast, duration and limbs to `src/internal/coupled-choreography/performSupportWalk.ts#performSupportWalk`. The Motion compiler solves the drape, walk and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.supportedWalk: Motion template. It plays the helped person in a supported walk, composing the two-arm drape goals with a straight walk through the mutual support-walk family; `src/internal/coupled-choreography/playSupportedWalk.ts#playSupportedWalk` builds the `Reach.both` drape arms and calls `performSupportWalk`. The feature case `social-support-walk` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` plays `supportedWalk` for `a` between two helpers standing 0.5 m to each side, as `AutoMovieMotionHumanSocial.supportWalk()` casts it. It requires `a`'s `drape` to come no later than `a`'s `walk`. It does not read the wrists on the helpers' shoulders or the 0.82 m/s pace.
