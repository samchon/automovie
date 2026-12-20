# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.kickBall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The selected instep targets the rear of the sphere along the heading or the directed line. The swing lasts 0.1 seconds before manner scaling. A launch uses the same line and the authored velocity.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSport.kickBall binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.kickBall: Composes the authored backswing and follow-through with a short forward stroke, instep leg strike through the ball and ball deflection; the compiler solves the kick and ball contact. It promises an instep that meets the lying ball at the stroke and sends it away. The capture case `ball-kick` in `packages/motions/src/executable/cases/ballStrikeCases.ts` kicks a football lying 0.15 m before the right toes at 20 m/s and requires the right toes' joint within 15 mm of the ball's surface at `stroke`, no sole socket of the kicking foot more than 10 mm below the floor, the support foot slipping at most 5 mm and no range-of-motion overshoot; the feature case `sport-kick-ball` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` requires `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax` in order, the ball within the site tolerance of its place until `stroke`, and moving along the floor by more than it after.
