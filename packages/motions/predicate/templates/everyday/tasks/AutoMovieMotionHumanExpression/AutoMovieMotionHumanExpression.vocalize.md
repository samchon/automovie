# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.vocalize

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared scream or shout from src/internal/human-expression/planHumanVocalize.ts#planHumanVocalize for the authored vocal kind and optional dwell, composing jaw, head and upper-body declarations with provisional angles.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanExpression.vocalize calls planHumanVocalize, which emits the vocal timing, head and trunk joint declarations and voice event from the authored kind; the Motion compiler solves the body motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanExpression.vocalize declares: Returns the prepared scream or shout from src/internal/human-expression/planHumanVocalize.ts#planHumanVocalize for the authored vocal kind and optional dwell, composing jaw, head and upper-body declarations with provisional angles. The public SDK feature cases in packages/motions/src/executable/cases/feature/mannerFeatures.ts ("cross", "genuflect", "kneel"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.test.ts ("everyday expression plan", "Check everyday expression cues, self-contact and self-action roll plans") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
