# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.aim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes raise and aimed phases with the crossbow stock laid on the sight line at the chosen carriage and a custody carry; the compiler solves the aiming arm.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal raise 0.7 and default hold one phases, an offset goal on the sight line using CROSSBOW_POSES and a carry effect from authored fields, without solving pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCrossbow.aim` keeps its promise: Composes raise and aimed phases with the crossbow stock laid on the sight line at the chosen carriage and a custody carry; the compiler solves the aiming arm. The SDK test coverage in `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` (crossbow-aim, crossbow-shoot) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
