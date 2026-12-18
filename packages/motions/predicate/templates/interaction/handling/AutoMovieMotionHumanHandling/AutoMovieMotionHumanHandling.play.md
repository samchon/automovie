# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.play

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes an instrument passage with `Hand.voice` press-site contacts for keys or strings, an approach phased to the first press, a play phase on that score operation and a recover phase, with optional support contact and pedal foot operation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/instrument-performance/prepareHumanPlay.ts#prepareHumanPlay`, which reads the first contact from the declared `AutoMovieMotionHumanHand.voice` operation, builds literal approach/play/recover phases and optional support/pedal declarations, and binds them to the precompiled `PLAY_ACTION` template. The Motion compiler solves the hand, digit and foot motion; no key or timing calculation remains in the template.
