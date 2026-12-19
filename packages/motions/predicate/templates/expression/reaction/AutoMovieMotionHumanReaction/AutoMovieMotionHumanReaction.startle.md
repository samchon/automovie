# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.startle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Delegates to AutoMovieMotionHumanReaction.flinch with intensity 1 for the authored threat target and parameters, keeping the reflex at full size.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.startle forwards the occurrence with the fixed intensity 1 to flinch; the Motion compiler solves the startle from the flinch declarations.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanReaction.startle declares: Delegates to AutoMovieMotionHumanReaction.flinch with intensity 1 for the authored threat target and parameters, keeping the reflex at full size. The public SDK feature cases in packages/motions/src/executable/cases/feature/reactionFeatures.ts ("startle", "grabbed", "shoved"); packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts ("records both feet and the seat", "sport balance recovery plan", "Start the capture response at the scheduled disturbance cue") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
