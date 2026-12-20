# src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.land

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An airborne entry absorbs the landing on the declared feet and support from touchdown through the authored recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanAerial.land binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An airborne entry absorbs the landing on the declared feet and support from touchdown through the authored recovery. The public SDK feature cases in packages/motions/src/executable/cases/feature/aerialFeatures.ts ("land", "aerial-jump-up", "jump"); packages/motions/src/executable/cases/feature/gymnasticsFeatures.ts ("gymnastics-handstand", "gymnastics", "salto") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
