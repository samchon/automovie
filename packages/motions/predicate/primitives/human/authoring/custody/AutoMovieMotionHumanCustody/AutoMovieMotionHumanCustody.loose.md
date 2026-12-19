# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.loose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a prop loosed from a launcher along a line at a speed, with optional opening hand; the Motion compiler releases it and computes the flight along that line.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyLoose` operation built from the loosed prop, line, speed and hand data.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanCustody.loose` keeps its promise: Motion primitive. It declares a prop loosed from a launcher along a line at a speed, with optional opening hand; the Motion compiler releases it and computes the flight along that line. The SDK cases in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-nock, archery-draw, archery-loose) and `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` (crossbow-aim, crossbow-shoot) and `packages/motions/src/executable/cases/feature/rifleFeatures.ts` (rifle-make-ready, rifle-present, rifle-fire) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
