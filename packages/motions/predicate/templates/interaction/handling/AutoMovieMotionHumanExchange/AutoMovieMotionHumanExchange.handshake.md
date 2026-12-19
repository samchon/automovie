# src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.handshake

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one partner's handshake or offered-hand decline, composing a shared handshake meeting, a reach goal to the meeting frame, palm closure and repeat-contract pumping, approach, clasp, shakeEnd and relax phases, and the shake outcome.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/partner-exchange/playHandshake.ts#playHandshake`, which builds the meeting with `Meeting.share`, reach and hand-close declarations, and a pump operand using `HANDSHAKE_CYCLE_SECONDS` data, then calls `performMutual`. The Motion compiler solves the meeting place, grip and pump timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanExchange.handshake: Motion template. It plays one partner's handshake or offered-hand decline, composing a shared handshake meeting, a reach goal to the meeting frame, palm closure and repeat-contract pumping, approach, clasp, shakeEnd and relax phases, and the shake outcome. The concrete case `exchange-handshake-m-tall-f-small` in `packages/motions/src/executable/cases/feature/exchangeFeatures.ts` exercises `AutoMovieMotionHumanExchange.handshake` through the public motion composition.
