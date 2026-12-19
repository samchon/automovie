# src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.handshake

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one partner's handshake or offered-hand decline, composing a shared handshake meeting, a reach goal to the meeting frame, palm closure and repeat-contract pumping, approach, clasp, shakeEnd and relax phases, and the shake outcome.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/partner-exchange/playHandshake.ts#playHandshake`, which builds the meeting with `Meeting.share`, reach and hand-close declarations, and a pump operand using `HANDSHAKE_CYCLE_SECONDS` data, then calls `performMutual`. The Motion compiler solves the meeting place, grip and pump timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanExchange.handshake` keeps its promise: Motion template. It plays one partner's handshake or offered-hand decline, composing a shared handshake meeting, a reach goal to the meeting frame, palm closure and repeat-contract pumping, approach, clasp, shakeEnd and relax phases, and the shake outcome. The SDK cases `exchange-handshake-m-tall-f-small`, `exchange-handshake-m-average-m-average`, `exchange-handshake-f-small-f-small`, `exchange-handshake-m-large-f-small`, `exchange-handshake-m-long-armed-m-short-armed` and `exchange-handshake-m-broad-m-narrow` in `packages/motions/src/executable/cases/feature/exchangeFeatures.ts` exercise the palm meeting, the clasp-to-release order and hold, the partners' spacing, low upper arms and the shared motion bounds of joint limits, clearance, continuity and determinism.
