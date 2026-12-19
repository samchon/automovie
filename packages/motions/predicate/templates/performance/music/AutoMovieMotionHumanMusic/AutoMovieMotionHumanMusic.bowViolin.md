# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.bowViolin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared bowed-string stroke from src/internal/bowed-string-motion/bowViolinHuman.ts#bowViolinHuman for the authored grip, violin, outer string and stroke direction and duration, composing the bowed-string declarations with cited contact-line data.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanMusic.bowViolin delegates to bowViolinHuman, which emits the authored stroke interval, contact, hair-line and bow-reach declarations; the Motion compiler solves the arm and bow motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMusic.bowViolin declares: Returns the prepared bowed-string stroke from src/internal/bowed-string-motion/bowViolinHuman.ts#bowViolinHuman for the authored grip, violin, outer string and stroke direction and duration, composing the bowed-string declarations with cited contact-line data. The public SDK feature cases in packages/motions/src/executable/cases/feature/violinFeatures.ts ("bow") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
