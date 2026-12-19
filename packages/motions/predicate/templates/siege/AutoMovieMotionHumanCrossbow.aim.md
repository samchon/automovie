# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.aim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes raise and aimed phases with the crossbow stock laid on the sight line at the chosen carriage and a custody carry; the compiler solves the aiming arm.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal raise 0.7 and default hold one phases, an offset goal on the sight line using CROSSBOW_POSES and a carry effect from authored fields, without solving pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCrossbow.aim: Composes raise and aimed phases with the crossbow stock laid on the sight line at the chosen carriage and a custody carry; the compiler solves the aiming arm. The concrete case `crossbow-aim` in `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` exercises `AutoMovieMotionHumanCrossbow.aim` through the public motion composition.
