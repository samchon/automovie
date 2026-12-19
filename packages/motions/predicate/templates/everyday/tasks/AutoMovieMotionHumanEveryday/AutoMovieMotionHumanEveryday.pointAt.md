# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.pointAt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared timed pointing phrase from src/internal/everyday/everydayPointAt.ts#everydayPointAt for the free side, target frame and approach and recovery lengths.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.pointAt delegates to everydayPointAt, which emits the aim/reach goal, phase and event declarations from authored inputs; the Motion compiler tracks the target and fits the arm.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanEveryday.pointAt declares: Returns the prepared timed pointing phrase from src/internal/everyday/everydayPointAt.ts#everydayPointAt for the free side, target frame and approach and recovery lengths. The public SDK feature cases in packages/motions/src/executable/cases/feature/reachFeatures.ts ("reach-point-at", "pointAt", "reach-point-behind-the-shoulder") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
