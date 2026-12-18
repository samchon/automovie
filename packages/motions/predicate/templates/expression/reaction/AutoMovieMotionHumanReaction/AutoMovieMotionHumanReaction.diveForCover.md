# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.diveForCover

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Delegates to AutoMovieMotionHumanFloor.lieDown with kind prone and hold 3 seconds for the authored position and manner, composing the lie-down template on the acquired floor.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.diveForCover forwards the occurrence parameters with the fixed prone and three-second hold values to the floor template; the Motion compiler solves the dive and floor supports.
