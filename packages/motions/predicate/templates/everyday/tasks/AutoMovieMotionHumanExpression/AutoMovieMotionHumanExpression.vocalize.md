# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.vocalize

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared scream or shout from src/internal/human-expression/planHumanVocalize.ts#planHumanVocalize for the authored vocal kind and optional dwell, composing jaw, head and upper-body declarations with provisional angles.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanExpression.vocalize calls planHumanVocalize, which emits the vocal timing, head and trunk joint declarations and voice event from the authored kind; the Motion compiler solves the body motion.
