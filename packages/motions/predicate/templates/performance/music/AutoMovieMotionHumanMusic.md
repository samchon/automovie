# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.conduct

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Stroke.beatFigure` over the entered body.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The meter, a point for each beat, the bars and the tempo are parameters. The template orders the points by meter: down and up, down, out and up, or down, inward, out and up.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `music-conduct-2-beats`, `music-conduct-3-beats` and `music-conduct-4-beats` ask for the beats of one bar in order, for a baton tip that moves between them and for the right hand's grip at each. The direction of a beat is not asked. The test beside the file asks that a second bar ends on the eighth beat.

# src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.bowViolin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Stroke.bowHair` of a bow already in the right hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The violin, the string, the direction, the travel of the hair, the sounding point, the tilt, the clearance and the lengths are parameters. An up-bow takes the same travel in the reverse order.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `violin-bow-down` and `violin-bow-up` ask for `contact` before `lift`, for a frog that moves between them and for the right hand's grip at both. That the hair stays on the string is not asked.
