# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.kickBall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the authored backswing and follow-through with a short forward stroke, instep leg strike through the ball and ball deflection; the compiler solves the kick and ball contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playKickBall, which writes literal foot facing and through vectors, the cited 0.1 s stroke and foot-peak range, and a sendBall request from authored params, without computing foot motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.kickBall` keeps its promise: Composes the authored backswing and follow-through with a short forward stroke, instep leg strike through the ball and ball deflection; the compiler solves the kick and ball contact. The SDK test coverage in `packages/motions/src/executable/cases/feature/sportFeatures.ts` (sport-kick-ball) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
