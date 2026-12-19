# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.chestTrap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes prepare and trap phases with sternum lean to the incoming point and a striking deflection of the ball at contact; the compiler solves the trunk and ball response.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playChestTrap, which writes literal phase durations, a within target from floorPoint and a sphere-contact deflect request with zero restitution, without computing chest or ball motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.chestTrap: Composes prepare and trap phases with sternum lean to the incoming point and a striking deflection of the ball at contact; the compiler solves the trunk and ball response. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("sport chestTrap prepares the sternum trap at the authored point") exercises `AutoMovieMotionHumanSport.chestTrap` directly and asserts that sport chestTrap prepares the sternum trap at the authored point.
