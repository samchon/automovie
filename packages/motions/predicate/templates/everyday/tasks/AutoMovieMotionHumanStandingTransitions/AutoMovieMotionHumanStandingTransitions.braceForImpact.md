# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.braceForImpact

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the held brace row from src/internal/standing-transitions/standingTransitionsBraceForImpact.ts#standingTransitionsBraceForImpact, composing AutoMovieMotionHumanEveryday.brace with the authored source, balance and duration for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.braceForImpact calls standingTransitionsBraceForImpact, which only fixes the brace row parameters and delegates the stance declaration and solve to the existing brace template and Motion compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStandingTransitions.braceForImpact declares: Returns the held brace row from src/internal/standing-transitions/standingTransitionsBraceForImpact.ts#standingTransitionsBraceForImpact, composing AutoMovieMotionHumanEveryday.brace with the authored source, balance and duration for the Motion compiler. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.test.ts ("everyday kneeling rows plan", "Each kneeling row bears on its knee and keeps its own hold and ending", "kneelBriefly ends on both feet at every skill") exercises this behavior through the public SDK and checks the compiled result.
