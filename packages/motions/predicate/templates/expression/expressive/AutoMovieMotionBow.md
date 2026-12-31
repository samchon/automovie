# src/templates/expression/expressive/AutoMovieMotionBow.ts#AutoMovieMotionBow.bow

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The whole act is one call of `AutoMovieMotionPassage.course` with the beats `still`, `low`, `left` and `risen`, four contacts that keep both feet, and the balance of the body over them.

The lean is a wish in the input `free` of a beat. That input takes public goals, and `measured` writes this one: the angle between a stated line, the upright of the hips turned by the authored degrees, and an `aimed` frame from the hips to the chest. The template adds no statement of its own beside the course.

The mass is asked to stay over its place at the begin, and the height of the hips to stay. How far the hips go back is therefore left to the compiler. `standsOn` writes these places from held frames and fixed spreads, and no angle or balance is worked out.

In `src/templates/expression/expressive/AutoMovieMotionBow.test.ts`, "a bow keeps both feet, leans the trunk by its degrees and keeps the weight where it was" fails if a foot leaves, if the lean is not the authored one, or if the weight is no longer asked to stay. "a bow measures all four supports and the trunk from the declared stand" fails if a place counts from another moment.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionBow.ts#AutoMovieMotionBow.curtsy

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A curtsy is one `AutoMovieMotionPassage.course` over `still`, `placed`, `low`, `left`, `risen`, `home` and `settled`.

One foot has contacts for the whole act. The other leaves at `still`, stands on its toes from `placed` to `risen` and is back at `home`. These beats are written in the source, so no departure is searched.

The place behind is the authored share of the leg back and across, turned over for the other foot by a declared factor. The sinking of the hips is a declared share too. The step behind and the step back name one duration, whether it is a number, a moment or a reach.

`src/templates/expression/expressive/AutoMovieMotionBow.test.ts#a curtsy stands on the toes of the foot behind while the hips are low, and brings that foot home` reads the supports at every beat. It fails if the foot leaves or lands at another beat, if the two steps differ in time, or if the hips do not sink by the declared share.

- satisfied: true
