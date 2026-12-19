# src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.stretch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Enters, holds and releases a named standing stretch or yoga pose through standingStretch, composing the pose's support, self-contacts, optional quadriceps hand close and phase declarations for performLayered and returning the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

standingStretch selects the pose builder from cited STRETCH_POSES data, maps authored side, hold, depth and manner into literal footPlaces, support, selfContacts, keys and default phase references, adds SETTLE and cut declarations and compiles through performLayered; the compiler solves joint ranges, foot placement and own-body contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStretching.stretch declares: Enters, holds and releases a named standing stretch or yoga pose through standingStretch, composing the pose's support, self-contacts, optional quadriceps hand close and phase declarations for performLayered and returning the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/stretchFeatures.ts ("stretch") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
