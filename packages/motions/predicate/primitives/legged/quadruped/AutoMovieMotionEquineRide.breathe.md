# src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.breathe

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Bind the authored breathing amplitudes to ribcage and nostril joints, coupled to left fore contact in the canter and gallop.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineRide.breathe` binds `ribcage: 'trunk'`, `nostrils: ['leftNostril', 'rightNostril']` and `coupled: { gaits: ['canter', 'gallop'], effector: 'leftFore', depth }` into one `IAutoMovieMotionLeggedBreath` literal without evaluating respiratory waveforms.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test `equine ride breathe compiles breathing on the horse's skin` in `AutoMovieMotionEquineRide.test.ts` compares a plain and breathing horse walk, verifying attached `skin` deformation, `trunk` ribcage, bilateral nostrils, bounded expansion and time variation.
