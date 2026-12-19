# src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.handstand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Kicks into a held handstand and steps down through performLayered, declaring fold, handsDown, inverted, relax and release phases with a Base.support body of entry foot contacts, palm contacts and FOLDED, INVERTED and stood posture keys, returning the prepared handstand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

handstand only fills literal phase lengths from the authored hold and the cited HALF_ENTRY and FOLD handstand data, writes support contacts and posture keys from FOLDED, INVERTED and STOOD_POSTURE, and binds them through performLayered to one of its module-constant compiled compositions; the compiler solves the fold, inversion and palm support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGymnastics.handstand declares: Kicks into a held handstand and steps down through performLayered, declaring fold, handsDown, inverted, relax and release phases with a Base.support body of entry foot contacts, palm contacts and FOLDED, INVERTED and stood posture keys, returning the prepared The public SDK feature cases in packages/motions/src/executable/cases/feature/gymnasticsFeatures.ts ("gymnastics-handstand", "gymnastics", "salto") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
