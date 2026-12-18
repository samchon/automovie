# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crabWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Walks chest up on hands and feet through floorCrabWalk, pairing AutoMovieMotionHumanBase.prepareCrabWalk with the authored clock and settled to arrived naming to return the prepared crawl.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorCrabWalk takes only the crawl and clock declarations from prepareCrabWalk, adds a deliberate getUp cut through defineHumanCuts and compiles through prepareFloorBase; the compiler resolves the settled hands-and-feet gait and balance.
