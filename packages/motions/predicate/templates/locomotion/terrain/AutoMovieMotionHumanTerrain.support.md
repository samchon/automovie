# src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.support

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bind the selected sequence of bearing stances to its own duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanTerrain.support` wraps `Base.support(p)` (or a `sided` pair of `Base.support` operands) inside `stancePlay` with a single operation-length `transfer` phase, solving no contacts or balance locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTerrain.test.ts checks the ledge target on a seated support.

