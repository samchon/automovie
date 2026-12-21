# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.scramble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Transfer through palms, right knee and left foot before freeing the hands.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanTerrain.scramble` maps `durations`, `lift` and `insets` (`palms`, `knee`, `feet`) into an eight-stance `Base.support` sequence ending `standing`, leaving ledge height fitting and limb clearance to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTerrain.test.ts checks the four-point support before handsFree, explicit knee and second-foot bearing times (`bears`) and left-foot step `lift`.

