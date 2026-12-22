# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.foldTowel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two grips on particles of the towel, one for each hand, that lift the edge, bring it over and let go. The solver of the cloth moves the rest.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The particles, the places of both hands at each stage and all seconds are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for both grips on the edge through the lift and the fold until the release. A case has to ask for the free corners over the opposite ones after the release.

# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.waveFlag

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.move` leads the staff through three poses. The entry requires the staff in the hand and the flag bound to it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three poses with their seconds and the frame are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The tests beside the file ask for a refusal of a missing, a loose or a differently mounted flag, and for a staff that stays in the hand through the reversal to the last pose. A case has to ask for a flag that trails its hoist.

# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.shakeSheet

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The two grips of `foldTowel` through three stages: open, snap and catch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The particles, the places of both hands at each stage and all seconds are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks that a longer snap delays the catch and the release. A case has to ask for a wave that reaches the free edge.

# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.pullRope

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The two grips of `foldTowel` on a rope, through one stage.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The particles, the places of both hands and the seconds are parameters. The hands keep their particles, so the rope does not run through them.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for two particles taken and a root left free. A case has to ask for a tight rope between the hands and the root.

# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.tieShoelace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The two grips of `foldTowel` on a lace that must hang on its anchor, through three stages: cross, thread and cinch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The particles, the places of both hands at each stage and all seconds are parameters. The anchor is required by the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for the anchor in all three stages. A case has to ask for strands that cross and stay crossed after the release.
