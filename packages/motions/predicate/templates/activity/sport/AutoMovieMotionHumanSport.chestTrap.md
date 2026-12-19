# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.chestTrap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes prepare and trap phases with sternum lean to the incoming point and a striking deflection of the ball at contact; the compiler solves the trunk and ball response.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playChestTrap, which writes literal phase durations, a within target from floorPoint and a sphere-contact deflect request with zero restitution, without computing chest or ball motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.chestTrap` keeps its promise: Composes prepare and trap phases with sternum lean to the incoming point and a striking deflection of the ball at contact; the compiler solves the trunk and ball response. The namespace SDK cases in `packages/motions/src/executable/cases/feature/golfFeatures.ts` (sport-golf-putt) and `packages/motions/src/executable/cases/feature/relayFeatures.ts` (relayFeatures) and `packages/motions/src/executable/cases/feature/sportFeatures.ts` (sport-step-vault, sport-sliding-tackle, sport-baseball-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
