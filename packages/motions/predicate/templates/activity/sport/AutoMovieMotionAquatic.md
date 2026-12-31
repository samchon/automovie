# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.treadWater

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The mean pose is one pass of `AutoMovieMotionPosture.groove`, each moving joint has one `AutoMovieMotionPosture.layOver` with a wave, and `AutoMovieMotionReach.keep` holds the stated frame, such as the head, at its place.

The whole act lasts the authored period times the cycles, declared once as a sum and used by the pass. Every wave and the kept frame end at the end of that pass. Both keys of the pass name the same mean, so a drawn mean is one value.

A curve is authored data: a mean and sines with amplitudes and phases. A mirrored limb declares the factor -1 on both. A joint without sines gets no wave. The water force is not asked for, and nothing here samples a wave.

In `src/templates/activity/sport/AutoMovieMotionAquatic.test.ts`, "a joint without sines has no wave and holds its mean through one pass over %i cycles" fails if the cycles are written out as passes or a wave is added. "a drawn mean is one value at both edges of the pass that holds it" fails if the two keys draw apart, and "a rig whose coordinates grow the other way is mirrored in its values" if the declared factor misses the mean or a sine.

- satisfied: true

# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.swim

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Two public primitives share one begin and one end: `AutoMovieMotionPassage.repeat` makes the strokes, and `AutoMovieMotionTravel.carry` leads the authored frame along the authored course.

The strokes, their phases and the positions of each limb are passed on whole, and so are the course, its pace and its tolerance. The way ends at the end of the last stroke, because it names that instant.

The two parts are not tied by a stroke length. The author states how far the swimmer goes and how often the arms turn, and no speed is derived from either.

In `src/templates/activity/sport/AutoMovieMotionAquatic.test.ts`, "its strokes come in every pass while it goes its way" fails if the way does not end with the last stroke. "swim plays parts with positions and contacts and observes their moments" fails if a position, a contact or the phase of a limb is lost on its way to `repeat`.

- satisfied: true
