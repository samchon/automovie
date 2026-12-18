# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.dropObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held prop's release into flight with inherited velocity at `dropped` and a relaxing hand shape over the remaining open phase, decisive at `dropped`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/prop-custody/prepareHumanDroppedObject.ts#prepareHumanDroppedObject`, which only emits the literal custodyLaunch inherit-aim operand and handShape declaration from the prop, side and authored cues, bound to the precompiled `PROP_DROP` template. The Motion compiler solves the release, flight and hand motion.
