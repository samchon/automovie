# src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.ride

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines a single riding phase with a stand-on-carrier operation and renamed end cue through CARRIER_STAND; the compiler solves the balanced deck ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal duration and end cue name into the phase record and forwards the carrier and sway settings, without reading deck motion.
