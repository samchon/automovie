# src/templates/locomotion/walking/AutoMovieMotionLegs.ts#AutoMovieMotionLegs.go

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares a body with any number of feet that goes at one speed. The author gives the feet with their phases, the stride, the period, the duty, the passes, the lift and how far the trunk sinks. The whole act is one call of the public `AutoMovieMotionPassage.steps`, and `end` refers to the end of that call.

Each foot becomes one end of `steps` with its phase. Its contact lasts from the declared `1 - duty` to the end of its pass. `before` and `after` hold it before its first swing and behind its last stand. The place of a stand is a `carried` frame whose shift is the stride times a declared `sum` of phase, one pass and half the duty. The trunk is the `carrier` of the same call, a public course of points on the clock of the gait. Which foot is last, and whether `leaves` or the phase comes first, stay the public number terms `greatest` and `least`. The compiler evaluates them.

Without feet the builder used to write a raw `cycle` of its own. It now passes the empty list to `steps` too, so the compiler still reports the missing member and the template states no cycle itself. The path of that cycle is `way/steps/way/pass`.

`sharedNumber` and `sharedFrame` name a varying input so that all places that refer to it read one draw. Fixed values are declared as such: the trunk may tilt by 4° (`STEADY`), it is low at 0.25 and 0.5 of the first pass (`SUNK`), and `STANDS` lets a standing foot turn by 45°, 20° and 20°.

`leggedWay.ts` uses it for the staged animals. `AutoMovieMotionLegs.test.ts` expects the empty gait to be reported and reads a varied period as one shared quantity of the cycle and of every moment counted in passes. Earlier CI failed the varied period in `AutoMovieMotionLocomotion.manner.test.ts` on an acceleration limit, which is open in Kinematics. The same suite draws the phases, the stride, the duty, the lift, the sinking and `leaves`, expects one name for each and lets no foot read the phase of another one. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true
