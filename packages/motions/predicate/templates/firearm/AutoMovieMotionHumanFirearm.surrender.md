# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.surrender

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes raise and surrendered phases with both flat palms reaching behind the head and a head yield; the compiler solves both arm reaches and head contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal raise 0.8 and default hold two phases and two behind-head place goals with touch and contact align, from the authored hold, without solving hands.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanFirearm.surrender` keeps its promise: Composes raise and surrendered phases with both flat palms reaching behind the head and a head yield; the compiler solves both arm reaches and head contact. The firearm stance, draw and fire promises have no dedicated SDK case yet; the closest checked weapon work is in `src/executable/cases/feature/weaponFeatures.ts` (`weapon-thrust`, `weapon-drop`, `weapon-armed-travel`).
