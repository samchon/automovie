# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.tipHat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared hat lift and reseat from src/internal/apparel/tipHat.ts#tipHat for the wearer, worn hat and acting hand, composing grip, reach and custody declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.tipHat delegates to prepareTipHat, whose helper composes only the authored hat phases, contacts and custody events; the Motion compiler solves the lift and seating.
