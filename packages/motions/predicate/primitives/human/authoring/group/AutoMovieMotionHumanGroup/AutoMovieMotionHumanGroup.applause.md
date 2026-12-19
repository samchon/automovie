# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.applause

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns clap cue declarations per member from src/internal/group/groupApplause.ts#groupApplause with cited own-rate bounds, shared 2 Hz rate and synchrony chance; the compiler places the pulses.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.applause calls groupApplause, which emits pulse declarations using Neda et al. rate data and a provisional spread without evaluating clap times or chance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.applause places each member's clap pulses using the shared beat or an independent rate and start. The public SDK test 'places each member's applause pulses in the shared beat, in their own rate or at their start' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts verifies generated beat tracks, shared versus independent rates and starts; the shared performance checks the cue times.
