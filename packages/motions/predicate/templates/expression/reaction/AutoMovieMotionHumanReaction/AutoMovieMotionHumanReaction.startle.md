# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.startle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Delegates to AutoMovieMotionHumanReaction.flinch with intensity 1 for the authored threat target and parameters, keeping the reflex at full size.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.startle forwards the occurrence with the fixed intensity 1 to flinch; the Motion compiler solves the startle from the flinch declarations.
