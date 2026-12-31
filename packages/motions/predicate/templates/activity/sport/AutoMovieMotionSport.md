# src/templates/activity/sport/AutoMovieMotionSport.ts#AutoMovieMotionSport.implementHit

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A swing with a bat, a racket or a foot is `AutoMovieMotionStriking.blow`, the thing that is hit leaves by `AutoMovieMotionStrike.send` at `contact`, and authored steps are an `AutoMovieMotionPassage.course` beside them.

The course is taken out of the blow and stated on the same level, with `goes: null` handed to the blow, so it exists once. `turn`, `contact`, `finish` and `end` are the moments of the blow by name.

The speed or the place of the thing after the hit is the input `leaves`. No impulse is computed from the swing. `arrival` exists only for a stated place and names the end of that flight. One shared cut calls off both the blow and the outer act. The steps and the grip go on behind it.

In `src/templates/activity/sport/AutoMovieMotionSport.test.ts`, "it lies until the hit, reaches its place by weight alone, and the end that hit it comes back" fails if the flight is led after the hit or starts with another speed than its place asks for. "covers speed leaves, held implement grips until %o, body goes course, and raised ends" fails if a stated leaving is replaced. "a drawn end calls off the swing and the flight at one moment, and the steps and the grip go on" fails if a part draws its own end, or if the course or the grip is cut with the swing.

- satisfied: true
