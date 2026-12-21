# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.climbUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares an `AutoMovieMotionHumanBase.support` operand keeping both rim grips through `handsFree`, planting the lead and trailing feet at `leadFootDown` and `bothFeetDown`, passing through the authored press, step, transfer and finish postures and ending standing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanLedge.climbUp` calls `ascend(props, 'climbUp', 'standing')`, passing rim grips, top footholds, five fixed phase lengths and four authored posture keys into `Base.support` while leaving contact forces and upright rise to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLedge.test.ts verifies the hand-release-after-both-feet contact order, posture key instants, standing ending base and public compiler program admission.
