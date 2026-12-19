# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.applyCream

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Strokes both cheeks with open palms by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.applyCream and the authored parameters.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.applyCream forwards the applyCream row to handToFace, which declares the two-cheek palm passes and lets the Motion compiler solve the hand contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFace.applyCream declares: Strokes both cheeks with open palms by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.applyCream and the authored parameters. The public SDK feature cases in packages/motions/src/executable/cases/feature/faceRestFeatures.ts ("habit", "rest"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.test.ts ("everyday hand to face", "Hand-to-face rows preserve their cues, dwell and displayed contact", "Drinking and phone acts keep prop custody and their authored clocks") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
