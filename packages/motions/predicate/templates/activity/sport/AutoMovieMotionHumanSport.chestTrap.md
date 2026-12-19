# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.chestTrap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes prepare and trap phases with sternum lean to the incoming point and a striking deflection of the ball at contact; the compiler solves the trunk and ball response.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playChestTrap, which writes literal phase durations, a within target from floorPoint and a sphere-contact deflect request with zero restitution, without computing chest or ball motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.chestTrap: Composes prepare and trap phases with sternum lean to the incoming point and a striking deflection of the ball at contact; the compiler solves the trunk and ball response. It promises a ball that stays where it hangs until the chest meets it at `trap` and then drops, while both feet stay planted. The feature case `sport-chest-trap` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` traps a football hanging a radius ahead of a chest mark 1.23 m up and 0.16 m ahead, and requires `prepare`, `trap` and `relax` in that order, the ball's centre within the site tolerance of its place from the film start to `trap`, the ball falling by more than the refinement tolerance from `trap` to the film end, and each sole within the slip tolerance of where it stood.
