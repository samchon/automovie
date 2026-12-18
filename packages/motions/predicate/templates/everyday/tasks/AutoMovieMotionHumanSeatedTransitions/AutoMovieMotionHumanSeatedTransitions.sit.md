# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.sit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared sit from src/internal/everyday/everydaySit.ts#everydaySit for the entered performer, declared seat and seated posture options, ending seated on the cited seat supports.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.sit calls everydaySit, which composes the descent, seat contact and supported sitting declarations; the Motion compiler solves the posture and seat contact.
