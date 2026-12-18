# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.sidePlank

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Holds a side plank through planned using the front family, the side stance list from matStances.side and the authored side hold, returning the prepared exercise.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

sidePlank only defaults the bearing side to right and passes the generated matStances side list to planned, which expands enter and leave stances and calls Terrain.support; the compiler resolves the turn onto one arm, stacked feet and return to the front support.
