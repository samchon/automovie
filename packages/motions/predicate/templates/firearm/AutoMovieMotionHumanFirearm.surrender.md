# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.surrender

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes raise and surrendered phases with both flat palms reaching behind the head and a head yield; the compiler solves both arm reaches and head contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal raise 0.8 and default hold two phases and two behind-head place goals with touch and contact align, from the authored hold, without solving hands.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFirearm.surrender: Composes raise and surrendered phases with both flat palms reaching behind the head and a head yield; the compiler solves both arm reaches and head contact. It promises both open hands laid on the head by `surrendered` and kept there. The feature case `firearm-surrender` in `packages/motions/src/executable/cases/feature/firearmFeatures.ts` surrenders for 1.2 s and requires a contact of each hand open from `surrendered` to the film end; it does not name the surface each hand bears on.
