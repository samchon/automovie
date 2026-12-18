# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.bowViolin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared bowed-string stroke from src/internal/bowed-string-motion/bowViolinHuman.ts#bowViolinHuman for the authored grip, violin, outer string and stroke direction and duration, composing the bowed-string declarations with cited contact-line data.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanMusic.bowViolin delegates to bowViolinHuman, which emits the authored stroke interval, contact, hair-line and bow-reach declarations; the Motion compiler solves the arm and bow motion.
