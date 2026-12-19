# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.takeFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a carrier pickup with the same reach, grip-on handle and lift declaration as pickup, using the carrier-specific cut table.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/pickup/prepareHumanPickUp.ts#prepareHumanPickUp` with the declared `CARRIER_PICKUP_CUTS` table; the helper only builds the phase and operand declarations bound to `PICK_UP`, and the Motion compiler solves the grip and lift.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.takeFromCarrier: Motion template. It composes a carrier pickup with the same reach, grip-on handle and lift declaration as pickup, using the carrier-specific cut table. The feature case `handling-take-from-carrier` in `packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts` stages a stock knitting needle just below elbow height before the right hand of an average performer, and plays `takeFromCarrier` by its `grip` with the right hand and a 0.1 m lift. It requires the needle's `grip` site to stay within the site tolerance of its staged place until `gripClosed`, and to rise by more than the site tolerance from `gripClosed` to the film's end.
