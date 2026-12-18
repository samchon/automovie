# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.surfaceInPlace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Runs an in-place surface bout through aquaticSwim, passing the authored water, cycles and stroke kind as a surface swim operation and returning the prepared bout.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

surfaceInPlace only renames the authored kind field to stroke beside the remaining bout params and calls aquaticSwim, which builds the swim declaration and compiles through prepareBuiltinMotion; the compiler resolves the stroke technique, rhythm and immersed body.
