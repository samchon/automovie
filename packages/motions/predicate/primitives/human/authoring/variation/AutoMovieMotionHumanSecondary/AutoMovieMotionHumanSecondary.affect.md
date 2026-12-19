# src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.affect

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Admits shown-affect displays by mapping each kind through AFFECT_DISPLAYS defaults and passing the pulses to src/internal/motion-compiler/film/affect/admitAffectLayer.ts#admitAffectLayer for the Motion compiler's layer service.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSecondary.affect uses AFFECT_DISPLAYS as authored display data and delegates admission to the Motion compiler's admitAffectLayer service; pulse synthesis and refusal checks run in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanSecondary.affect admits shown-affect displays with defaults and explicit duration, amplitude and seed. The public SDK tests 'admits every affect kind with its defaults and keeps explicit duration and amplitude' and 'refuses invalid affect displays, keeps the admitted ones and reports their film time' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.test.ts verify all nine kinds, deterministic replay, and refusals at the duration and amplitude paths with film time while admitted displays stay in the value.
