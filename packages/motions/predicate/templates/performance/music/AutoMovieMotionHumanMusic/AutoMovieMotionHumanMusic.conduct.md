# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.conduct

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared conducting action from src/internal/conducting/conductHuman.ts#conductHuman for the held baton, tip site, meter and music cues, composing baton beat-figure trace and grip declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanMusic.conduct calls conductHuman, which combines the authored beat source and meter with the conducting declarations and holds; the Motion compiler evaluates cue beats and solves the baton arm.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMusic.conduct declares: Returns the prepared conducting action from src/internal/conducting/conductHuman.ts#conductHuman for the held baton, tip site, meter and music cues, composing baton beat-figure trace and grip declarations for the Motion compiler. The public SDK feature cases in packages/motions/src/executable/cases/feature/musicFeatures.ts ("stand", "take", "conduct") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
