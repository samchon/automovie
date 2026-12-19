# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.bowHair

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartDrawAcross declaration produced by src/internal/bowed-string-motion/declareHumanBowHair.ts#declareHumanBowHair for the bow hair's sounding point, tilt, travel and clearance; the Motion compiler fits the stroke.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanInstrumentStroke.bowHair calls declareHumanBowHair, which only copies the authored bow-string parameters and phase names into a drawAcross declaration and computes nothing itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanInstrumentStroke.bowHair declares: Returns the IAutoMovieMotionHumanPartDrawAcross declaration produced by src/internal/bowed-string-motion/declareHumanBowHair.ts#declareHumanBowHair for the bow hair's sounding point, tilt, travel and clearance; the Motion compiler fits the stroke. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
