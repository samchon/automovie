# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.brace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared staggered brace response from src/internal/everyday/everydayBrace.ts#everydayBrace for the authored force source, brace kind and duration; the Motion compiler solves the stance and contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.brace delegates to everydayBrace, whose declaration builder emits the timed stance, raised-palm force and foot support data; it computes no balance or foot placement.
