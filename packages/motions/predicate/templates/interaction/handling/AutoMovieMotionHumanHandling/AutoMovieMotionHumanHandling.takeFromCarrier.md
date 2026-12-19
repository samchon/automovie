# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.takeFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a carrier pickup with the same reach, grip-on handle and lift declaration as pickup, using the carrier-specific cut table.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/pickup/prepareHumanPickUp.ts#prepareHumanPickUp` with the declared `CARRIER_PICKUP_CUTS` table; the helper only builds the phase and operand declarations bound to `PICK_UP`, and the Motion compiler solves the grip and lift.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanHandling.takeFromCarrier` keeps its promise: Motion template. It composes a carrier pickup with the same reach, grip-on handle and lift declaration as pickup, using the carrier-specific cut table. The SDK test coverage in `packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts` (handling-take-from-carrier) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
