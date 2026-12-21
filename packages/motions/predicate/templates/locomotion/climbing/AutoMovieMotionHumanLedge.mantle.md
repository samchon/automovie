# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.mantle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares an `AutoMovieMotionHumanBase.support` operand keeping both rim grips through `handsFree`, planting the lead and trailing feet at `leadFootDown` and `bothFeetDown`, passing through the authored press, step, transfer and finish postures and ending crouched.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanLedge.mantle` calls `ascend(props, 'mantle', 'crouched')`, passing rim grips, top footholds, five fixed phase lengths and crouched `finishPose` into `Base.support` while leaving press-over kinematics to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLedge.test.ts verifies the hand-release-after-both-feet contact order, posture key instants, crouched ending base and public compiler program admission.
