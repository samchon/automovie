# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressHat

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared hat-wearing action from src/internal/wardrobe/wardrobeHeadwear.ts#wardrobeHeadwear with item "hat" for the held hat, hand and manner, composing headwear declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.dressHat calls wardrobeHeadwear with the hat kind, which builds the wear reach, contacts and phase declarations from authored parameters; no head or hat fit is solved in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanWardrobe.dressHat` puts a right-held hat with a brim onto the crown, settling the steadying hand through the stroke and releasing at `relax` while refusing an unheld hat; its test `dressHat and dressGlasses transfer a held prop to the head at stroke` in `packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.test.ts` drives the hat row to verify dress family and stroke decision, cue ordering, the right grip ending at stroke, one crown wear starting at stroke, stand and walk cuts at relax, and the participant refusal.
