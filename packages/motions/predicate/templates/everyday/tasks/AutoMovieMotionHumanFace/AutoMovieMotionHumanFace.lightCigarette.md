# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.lightCigarette

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Brings a lighter toward a cigarette by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.lightCigarette, composing a stopped approach and return declaration for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.lightCigarette forwards the lightCigarette row through handToFace; the row declares the ahead stop and return and the Motion compiler solves the reach.
