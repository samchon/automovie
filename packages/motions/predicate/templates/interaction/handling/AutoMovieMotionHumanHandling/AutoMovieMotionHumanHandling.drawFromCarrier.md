# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.drawFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a carried object's move from its carrier seat to the opening along the carrier line, with an aimed frame-length phase and a custody move path to the opening frame, decisive at `drawn`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrier-draw/prepareHumanCarrierDraw.ts#prepareHumanCarrierDraw`, which builds the literal site target, aimed phase, phase alias and `custodyMove` path declaration bound to the precompiled `CARRIER_DRAW` template. The Motion compiler solves the prop path and hand grip.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.drawFromCarrier: Motion template. It composes a carried object's move from its carrier seat to the opening along the carrier line, with an aimed frame-length phase and a custody move path to the opening frame, decisive at `drawn`. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling drawFromCarrier refuses an unstaged carrier draw") exercises `AutoMovieMotionHumanHandling.drawFromCarrier` directly and asserts that handling drawFromCarrier refuses an unstaged carrier draw.
