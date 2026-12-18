# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.hang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Holds a two-hand ledge hang through ledgeHang, which declares a support operation bearing on both GRIP grips over the authored hold parameter and returns the prepared hang.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

ledgeHang maps the authored grip frames to literal support contacts and compiles through prepareBuiltinMotion with LEDGE_HANG_CUTS; the compiler keeps both grips and the hanging body, with no contact or pose calculation in the helper.
