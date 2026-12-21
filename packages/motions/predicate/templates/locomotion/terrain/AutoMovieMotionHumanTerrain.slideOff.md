# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.slideOff

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Retain palm support as both feet return to the ground.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanTerrain.slideOff` maps `durations`, `bear` and `insets` (`seat`, `palms`) into a three-stance `Base.support` sequence (`braced`, `landed`, `standing`), leaving ledge drop height and weight transfer to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTerrain.test.ts checks the release of both palms after landing and the explicit `bear` time on the feet-replacing-seat transfer.

