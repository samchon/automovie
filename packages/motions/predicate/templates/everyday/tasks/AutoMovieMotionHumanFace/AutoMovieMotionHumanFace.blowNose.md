# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.blowNose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Bows the head to meet a tissue or miming palm by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.blowNose carrying the authored head bow.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.blowNose merges the authored head value into the cited blowNose row and calls handToFace; the Motion compiler solves the bow and nose contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFace.blowNose declares: Bows the head to meet a tissue or miming palm by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.blowNose carrying the authored head bow. The public SDK feature cases in packages/motions/src/executable/cases/feature/faceRestFeatures.ts ("habit", "rest"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.test.ts ("everyday hand to face", "Hand-to-face rows preserve their cues, dwell and displayed contact", "Drinking and phone acts keep prop custody and their authored clocks") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
