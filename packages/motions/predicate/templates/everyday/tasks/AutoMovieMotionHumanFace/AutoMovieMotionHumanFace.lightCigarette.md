# src/templates/everyday/tasks/AutoMovieMotionHumanFace.ts#AutoMovieMotionHumanFace.lightCigarette

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Brings a lighter toward a cigarette by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.lightCigarette, composing a stopped approach and return declaration for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanFace.lightCigarette forwards the lightCigarette row through handToFace; the row declares the ahead stop and return and the Motion compiler solves the reach.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFace.lightCigarette declares: Brings a lighter toward a cigarette by delegating to AutoMovieMotionHumanFace.handToFace with HABIT_ROWS.lightCigarette, composing a stopped approach and return declaration for the Motion compiler. The public SDK feature cases in packages/motions/src/executable/cases/feature/faceRestFeatures.ts ("habit", "rest"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanFace.test.ts ("everyday hand to face", "Hand-to-face rows preserve their cues, dwell and displayed contact", "Drinking and phone acts keep prop custody and their authored clocks") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
