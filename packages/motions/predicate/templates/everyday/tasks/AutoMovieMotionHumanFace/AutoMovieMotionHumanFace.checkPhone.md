# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.checkPhone

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Raises a held or implied phone for reading by delegating to AutoMovieMotionHumanFace.handToFace with point "screen", kind "read" and the authored phone parameters.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.checkPhone composes handToFace with the literal screen read selection, leaving the face target, hand placement and stroke declarations to playFaceTask and their solving to the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFace.checkPhone declares: Raises a held or implied phone for reading by delegating to AutoMovieMotionHumanFace.handToFace with point "screen", kind "read" and the authored phone parameters. The public SDK feature cases in packages/motions/src/executable/cases/feature/faceRestFeatures.ts ("habit", "rest"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.test.ts ("everyday hand to face", "Hand-to-face rows preserve their cues, dwell and displayed contact", "Drinking and phone acts keep prop custody and their authored clocks") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
