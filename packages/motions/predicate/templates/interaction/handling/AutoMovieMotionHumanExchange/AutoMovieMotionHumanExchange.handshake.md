# src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.handshake

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays one partner's handshake or offered-hand decline, composing a shared handshake meeting, a reach goal to the meeting frame, palm closure and repeat-contract pumping, approach, clasp, shakeEnd and relax phases, and the shake outcome.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/partner-exchange/playHandshake.ts#playHandshake`, which builds the meeting with `Meeting.share`, reach and hand-close declarations, and a pump operand using `HANDSHAKE_CYCLE_SECONDS` data, then calls `performMutual`. The Motion compiler solves the meeting place, grip and pump timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanExchange.handshake` clasps the partner's hand at `clasp`, pumps `count` cycles to `shakeEnd` and parts at `release`, or offers a hand the partner refuses. In `packages/motions/src/executable/cases/feature/exchangeFeatures.ts`, the six `exchange-handshake-<first>-<second>` body pairs order `clasp` before `release`, hold the hands joined 1.5 to 2.5 s, meet both right palms throughout, keep the partners 0.46 to 1.2 m apart chest to chest at the clasp and the upper arms within 45 degrees; `exchange-handshake-three-pumps` lasts three cycles at 2.43 Hz, within half a cycle, from `clasp` to `shakeEnd`; `exchange-handshake-left-handed` meets the left palms when the first partner is left-handed and no hand is named; `exchange-handshake-offer-refused` publishes `ready` before `relax`, grips nothing and returns the offered palm while the refuser's palm stays still; `exchange-handshake-no-pump` is refused on `count` 0.
