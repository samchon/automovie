# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.brace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared staggered brace response from src/internal/everyday/everydayBrace.ts#everydayBrace for the authored force source, brace kind and duration; the Motion compiler solves the stance and contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.brace delegates to everydayBrace, whose declaration builder emits the timed stance, raised-palm force and foot support data; it computes no balance or foot placement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanEveryday.brace declares: Returns the prepared staggered brace response from src/internal/everyday/everydayBrace.ts#everydayBrace for the authored force source, brace kind and duration; the Motion compiler solves the stance and contacts. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.test.ts ("everyday kneeling rows plan", "Each kneeling row bears on its knee and keeps its own hold and ending", "kneelBriefly ends on both feet at every skill") exercises this behavior through the public SDK and checks the compiled result.
