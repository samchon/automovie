# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.traverse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bind each timed footfall to a footwork step and settle after the last landing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanTerrain.traverse` maps each `steps` entry to consecutive `footfall<i>` instants and fixed phase lengths plus `settle` inside `Base.footwork`, leaving sliding-foot loads and clearance to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTerrain.test.ts checks a loaded slide and the arrival alias.

