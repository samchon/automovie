# src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.barSwing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Draws to the bar and swings through performLayered, declaring a draw phase and repeated swing phases measured by AutoMovieMotionHumanBase.measureSwing over an AutoMovieMotionHumanBase.swing operation, returning the prepared swing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

barSwing maps authored holds, amplitude, draw and toward into the Base.swing primitive, builds numbered phase names from the authored count and references the swing operation for timing, adds a barSwing cut through defineHumanCuts and compiles through performLayered; the compiler computes pendulum motion and grip support.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGymnastics.barSwing declares: Draws to the bar and swings through performLayered, declaring a draw phase and repeated swing phases measured by AutoMovieMotionHumanBase.measureSwing over an AutoMovieMotionHumanBase.swing operation, returning the prepared swing. The public SDK test packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.barSwing.test.ts ("draws off a dead hang on two offset grips and times complete bar cycles") exercises this behavior through the public SDK and checks the compiled result.
