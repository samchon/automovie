# src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.sunSalutation

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs one sun salutation through Terrain.support using the stance and entered route declarations produced by matStances.salute for the authored hold and stay options, returning the prepared round.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

sunSalutation defaults the hold to zero and stay to false, then passes the literal matStances salute payload directly to Terrain.support, which compiles with performStances; the compiler computes every upward and downward posture, support transfer and hold.
