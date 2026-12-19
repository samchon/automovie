# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.surrender

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes raise and surrendered phases with both flat palms reaching behind the head and a head yield; the compiler solves both arm reaches and head contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal raise 0.8 and default hold two phases and two behind-head place goals with touch and contact align, from the authored hold, without solving hands.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFirearm.surrender: Composes raise and surrendered phases with both flat palms reaching behind the head and a head yield; the compiler solves both arm reaches and head contact. The public SDK test `packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.test.ts` ("firearm surrender prepares the hands-up hold") exercises `AutoMovieMotionHumanFirearm.surrender` directly and asserts that firearm surrender prepares the hands-up hold.
