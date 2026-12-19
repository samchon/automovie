# src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.laugh

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared laugh from src/internal/human-expression/planHumanLaugh.ts#planHumanLaugh with six authored pulses and cited approximately 210 ms note spacing, composing vocal, trunk and shoulder declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanExpression.laugh calls planHumanLaugh, which emits the laughing phases, jaw and trunk declaration data and note events from provisional values; the Motion compiler performs the motion solve.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanExpression.laugh declares: Returns the prepared laugh from src/internal/human-expression/planHumanLaugh.ts#planHumanLaugh with six authored pulses and cited approximately 210 ms note spacing, composing vocal, trunk and shoulder declarations for the Motion compiler. The public SDK feature cases in packages/motions/src/executable/cases/feature/mannerFeatures.ts ("cross", "genuflect", "kneel"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.test.ts ("everyday expression plan", "Check everyday expression cues, self-contact and self-action roll plans") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
