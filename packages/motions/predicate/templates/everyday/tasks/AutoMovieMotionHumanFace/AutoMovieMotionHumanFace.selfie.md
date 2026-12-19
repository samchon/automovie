# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.selfie

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Presents a held or implied phone at eye level by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.selfie and the authored phone parameters.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.selfie forwards through handToFace and playFaceTask with the cited selfie row; the Motion compiler solves the presentation reach and framing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFace.selfie declares: Presents a held or implied phone at eye level by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.selfie and the authored phone parameters. The public SDK feature cases in packages/motions/src/executable/cases/feature/faceRestFeatures.ts ("habit", "rest"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.test.ts ("everyday hand to face", "Hand-to-face rows preserve their cues, dwell and displayed contact", "Drinking and phone acts keep prop custody and their authored clocks") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
