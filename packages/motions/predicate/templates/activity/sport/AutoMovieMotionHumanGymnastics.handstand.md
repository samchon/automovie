# src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.handstand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Kicks into a held handstand and steps down through performLayered, declaring fold, handsDown, inverted, relax and release phases with a Base.support body of entry foot contacts, palm contacts and FOLDED, INVERTED and stood posture keys, returning the prepared handstand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

handstand only fills literal phase lengths from the authored hold and the cited HALF_ENTRY and FOLD handstand data, writes support contacts and posture keys from FOLDED, INVERTED and STOOD_POSTURE, and compiles via performLayered and prepareBuiltinMotion; the compiler solves the fold, inversion and palm support.
