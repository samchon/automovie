# src/templates/performance/percussion/AutoMovieMotionHumanPercussion.ts#AutoMovieMotionHumanPercussion.cymbalStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared cymbal strike from src/internal/percussion-strokes/strikeHumanStick.ts#strikeHumanStick for the authored cymbal, hand and stick, naming the fixed cymbal edge face surface in the strike declaration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanPercussion.cymbalStrike calls strikeHumanStick with the cymbal's edge site surface declaration; the helper composes the ready, contact and recover declarations and the Motion compiler solves the stick and arm motion.
