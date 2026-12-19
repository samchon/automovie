# src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.bowHair

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartDrawAcross declaration produced by src/internal/bowed-string-motion/declareHumanBowHair.ts#declareHumanBowHair for the bow hair's sounding point, tilt, travel and clearance; the Motion compiler fits the stroke.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanInstrumentStroke.bowHair calls declareHumanBowHair, which only copies the authored bow-string parameters and phase names into a drawAcross declaration and computes nothing itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanInstrumentStroke.bowHair declares: Returns the IAutoMovieMotionHumanPartDrawAcross produced by src/internal/bowed-string-motion/declareHumanBowHair.ts#declareHumanBowHair for the bow hair's sounding point, tilt, travel and clearance, and the Motion compiler fits the stroke. The public SDK test packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.test.ts ("bowHair declares the right-hand draw across the authored string, hair, sounding point and clearance") calls bowHair down and up for a string site and bow, checks the right-hand drawAcross declaration carries edge hairFrog to hairTip, bar string target, sounding at, tilt, travel, clearance and ready/contact/lift/end instants, preserves the up-bow travel reversal, and repeats identically.
