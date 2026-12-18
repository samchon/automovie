# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.fistBump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one role of a fist bump at chest height by combining the shared meeting, reach/arm and hand shape primitives through the high-five family; `src/internal/coupled-choreography/humanSocialFistBump.ts#humanSocialFistBump` sets the meeting kind to the fist variant and delegates to `src/internal/partner-contact/playHighFive.ts#playHighFive`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `humanSocialFistBump` helper only adds `kind: "fist"` and the `fistBump` action name before `playHighFive`, which builds a declaration through `Meeting.share`, `Reach` and `performMutual`. The Motion compiler solves the shared contact.
