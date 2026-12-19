# src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.affect

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Admits shown-affect displays by mapping each kind through AFFECT_DISPLAYS defaults and passing the pulses to src/internal/motion-compiler/film/affect/admitAffectLayer.ts#admitAffectLayer for the Motion compiler's layer service.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSecondary.affect uses AFFECT_DISPLAYS as authored display data and delegates admission to the Motion compiler's admitAffectLayer service; pulse synthesis and refusal checks run in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanSecondary.affect declares: Admits shown-affect displays by mapping each kind through AFFECT_DISPLAYS defaults and passing the pulses to src/internal/motion-compiler/film/affect/admitAffectLayer.ts#admitAffectLayer for the Motion compiler's layer service. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
