# src/templates/performance/percussion/AutoMovieMotionHumanPercussion.ts#AutoMovieMotionHumanPercussion.sideDrumStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared side-drum strike from src/internal/percussion-strokes/strikeHumanStick.ts#strikeHumanStick for the authored drum, hand and stick, naming the fixed batter head face surface in the strike declaration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanPercussion.sideDrumStrike calls strikeHumanStick with the drum's head site surface declaration; the helper composes the strike phases and contacts and the Motion compiler solves the stick motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanPercussion.sideDrumStrike declares: Returns the prepared side-drum strike from src/internal/percussion-strokes/strikeHumanStick.ts#strikeHumanStick for the authored drum, hand and stick, naming the fixed batter head face surface in the strike declaration. The public SDK feature cases in packages/motions/src/executable/cases/feature/percussionFeatures.ts ("percussion-side-drum", "strike", "percussion-cymbal") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
