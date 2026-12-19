# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.dropObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held prop's release into flight with inherited velocity at `dropped` and a relaxing hand shape over the remaining open phase, decisive at `dropped`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/prop-custody/prepareHumanDroppedObject.ts#prepareHumanDroppedObject`, which only emits the literal custodyLaunch inherit-aim operand and handShape declaration from the prop, side and authored cues, bound to the precompiled `PROP_DROP` template. The Motion compiler solves the release, flight and hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHousehold.dropObject: Motion template. It composes a held prop's release into flight with inherited velocity at `dropped` and a relaxing hand shape over the remaining open phase, decisive at `dropped`. The feature case `release-dropped-cup` in `packages/motions/src/executable/cases/feature/releaseFeatures.ts` stages a stock drinkware cup held at its `body` in an average performer's right hand and plays `dropObject` of it with the right hand, holding 0.4 seconds and opening over 0.45 seconds. It requires the right hand to grip the cup at the start of the film and no longer at its end, and the cup's `body` site to fall from `dropped` to the end of the film by more than the shared site tolerance.
