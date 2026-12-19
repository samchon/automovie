# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.applyLipstick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Draws a lipstick tip across the lips by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.applyLipstick and the authored hand or prop parameters.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.applyLipstick calls handToFace with the cited lipstick row; the row's mouth target and stroke declarations are solved by the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFace.applyLipstick declares: Draws a lipstick tip across the lips by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.applyLipstick and the authored hand or prop parameters. The public SDK feature cases in packages/motions/src/executable/cases/feature/faceRestFeatures.ts ("habit", "rest"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.test.ts ("everyday hand to face", "Hand-to-face rows preserve their cues, dwell and displayed contact", "Drinking and phone acts keep prop custody and their authored clocks") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
