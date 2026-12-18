# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.braceForImpact

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the held brace row from src/internal/standing-transitions/standingTransitionsBraceForImpact.ts#standingTransitionsBraceForImpact, composing AutoMovieMotionHumanEveryday.brace with the authored source, balance and duration for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.braceForImpact calls standingTransitionsBraceForImpact, which only fixes the brace row parameters and delegates the stance declaration and solve to the existing brace template and Motion compiler.
