# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.mantle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Traverses the ledge ascent through ledgeAscend as a mantle ending crouched, combining rim grips, lead and trailing foot plants and authored press, step, transfer and finish postures on the sequence clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

ledgeAscend builds only literal support contacts and posture keys from the authored grip and foot frames and pose records, looks up the trailing side through OTHER_SIDE, and compiles with prepareBuiltinMotion; the compiler solves the press, foot plants and balance.
