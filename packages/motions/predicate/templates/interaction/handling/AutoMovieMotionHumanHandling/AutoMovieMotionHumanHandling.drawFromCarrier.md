# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.drawFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a carried object's move from its carrier seat to the opening along the carrier line, with an aimed frame-length phase and a custody move path to the opening frame, decisive at `drawn`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrier-draw/prepareHumanCarrierDraw.ts#prepareHumanCarrierDraw`, which builds the literal site target, aimed phase, phase alias and `custodyMove` path declaration bound to the precompiled `CARRIER_DRAW` template. The Motion compiler solves the prop path and hand grip.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanHandling.drawFromCarrier` keeps its promise: Motion template. It composes a carried object's move from its carrier seat to the opening along the carrier line, with an aimed frame-length phase and a custody move path to the opening frame, decisive at `drawn`. The namespace SDK cases in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/bringFeatures.ts` (bringFeatures, handling-bring-needle-tips) and `packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts` (handling-take-from-carrier) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
