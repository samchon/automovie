# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.applause

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns clap cue declarations per member from src/internal/group/groupApplause.ts#groupApplause with cited own-rate bounds, shared 2 Hz rate and synchrony chance; the compiler places the pulses.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.applause calls groupApplause, which emits pulse declarations using Neda et al. rate data and a provisional spread without evaluating clap times or chance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.applause declares: Returns clap cue declarations per member from src/internal/group/groupApplause.ts#groupApplause with cited own-rate bounds, shared 2 Hz rate and synchrony chance; the compiler places the pulses. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
