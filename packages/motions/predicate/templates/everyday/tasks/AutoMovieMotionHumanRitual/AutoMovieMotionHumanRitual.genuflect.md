# src/templates/everyday/tasks/AutoMovieMotionHumanRitual.ts#AutoMovieMotionHumanRitual.genuflect

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared right-knee genuflection from src/internal/standing-transitions/standingTransitionsGenuflect.ts#standingTransitionsGenuflect, composing the step-back, kneel and rise declarations from the cited rite and authored manner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanRitual.genuflect calls standingTransitionsGenuflect, which declares the kneel row with its cited step and timing and delegates support solving to the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanRitual.genuflect declares: Returns the prepared right-knee genuflection from src/internal/standing-transitions/standingTransitionsGenuflect.ts#standingTransitionsGenuflect, composing the step-back, kneel and rise declarations from the cited rite and authored manner. The public SDK feature cases in packages/motions/src/executable/cases/feature/mannerFeatures.ts ("cross", "genuflect", "kneel") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
