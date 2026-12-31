# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.steps

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A figure is one `AutoMovieMotionPassage.course`. Every authored step becomes three beats: the foot leaves, passes the middle and stands.

The foot leaves the authored `air` before its footfall, and the middle is the public moment at half of that time. The place there is a public frame between the held place at the departure and the next foothold, raised by the authored lift. No position is averaged here.

Each foothold lasts from its step to the authored `until`, and the opening supports to the authored `opening`. The loop looks for no later step of the same foot. The weight goes over the part of the other foot that `bears` names, and an authored place of the hips replaces the wish over the landing foot.

In `src/templates/performance/music/AutoMovieMotionDance.test.ts`, "a step hands its authored times on and leaves their sum to the reader of the staging" fails if a time is added up here, "a toe releases at the authored beat even before that foot takes another step" fails if a support ends at a looked-up step, and "the hips go where a step says, or face as it says over the foot that lands, and face at last as the close says" fails if an authored place and the wish over the foot are both stated. In `AutoMovieMotionDance.bodies.test.ts` beside it, the "steps to beats of the … lift the foot, set its ball at its place and lower the hips" cases fail if the middle beat loses its lift or its time.

- satisfied: true

# src/templates/performance/music/AutoMovieMotionDance.ts#AutoMovieMotionDance.sway

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The feet stand by `AutoMovieMotionContact.bear`. The hips enter by an `AutoMovieMotionPassage.course`, sway by `AutoMovieMotionPassage.repeat` and come to rest by a second course.

One set of poses serves all three calls: upright, on the beat and on the rise, the last two also for the other side by the declared factor -1. They are authored shares of the leg. With only a dip the hips go between two of them, and with neither a dip nor a side the body just stands.

The loop over the passes gives public names to beats: `beat1`, `up1` and so on name positions of the cycle in that pass. In a still body there is no cycle, so the instants of the group `clock` and authored shares between them carry the same names.

The tempo of a moving sway is one named number for the cycle and the closing beats. A side needs two beats for a pass and declares the double period. Which foot is free is an input, and no weight shift is derived from the music.

In `src/templates/performance/music/AutoMovieMotionDance.test.ts`, "sway hands its passes to a cycle and names every beat and rise" fails if the passes are written out as beats or a name is lost, the "sway uses one clock with and without public names over … passes" cases fail if names change the timing, "a drawn quantity of a dance has one name wherever its way, its supports and its beats use it" fails if the cycle and the close draw different tempos, and "who sways stands on both feet but for the parts that are free" fails if a free part bears.

- satisfied: true
