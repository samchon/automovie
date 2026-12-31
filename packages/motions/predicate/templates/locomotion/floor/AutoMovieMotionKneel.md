# src/templates/locomotion/floor/AutoMovieMotionKneel.ts#AutoMovieMotionKneel.crouch

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares a crouch over both feet, held and left again if the author says so. It is one `AutoMovieMotionPassage.course` with the beats `still`, `lowest` and, where stated, `kept` and `stood`.

The depth is one of three named ones or the author's own angles of knee and trunk with flat or raised heels. The hips have no stated height. Knees and lean are goals on joints and the chest, and the compiler finds where the body then is over its feet. A knee angle and a lean have one name each, so the held pose repeats the same draw.

The feet stay on the ground by `kept` directions from the moment of standing, and `supported` carries the hips and chest of the stand with a ground that moves. Both are public frame references. A hold of literal 0 states no second beat, and `rises: null` states no return. A drawn duration that turns out to be 0 keeps its beat and is left to the compiler.

Fixed data are the three depths (75°, 120° and 140° of the knee with leans of 45°, 30° and 20°), the arms ahead by 35° when they are not braced, and the spreads. With `braced` each palm is asked on its thigh and the compiler finds the reach.

`kneelCases.ts` and `transitionActs.ts` crouch with it. The crouches passed in an earlier CI run whose declarations did not yet state the arms. `AutoMovieMotionKneel.test.ts` draws the knee and the lean of a crouch and expects the held pose to repeat them. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/templates/locomotion/floor/AutoMovieMotionKneel.ts#AutoMovieMotionKneel.kneel

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares a body that steps back, kneels on one knee, on both or back on its heels, and may rise again. It is one `AutoMovieMotionPassage.course`. `kneelWays` lists the beats and contacts for the authored `on`, `side`, `braced` and `rises`.

The foot passes the middle of its step at `out`, a public `between` moment of `load` and `back` with the share 0.5. `back` itself counts from `load`, so the step has one stated duration. The return does the same with `returns` and `home`. The place half way is the authored distance times a declared factor, and the distance has one name on both ways.

Both knees come to the ground where the shank lets them, through `kept` directions at the beat of their landing. The template does not state a place for a knee. The weight goes over named sites, and with both feet apart it takes `form.share` and its declared complement. For two knees the list gets further beats in which the weight changes over, there and back. Which contacts and spans of balance exist follows from the authored variants.

`form` holds the four lengths and shares of the step, and `FORM` and `SHIFTS` are data for a caller. Fixed values are 140° of the knees on the heels, the arms 5° out, the bounds of 35° for a kneeling knee and the spreads.

`kneelCases.ts` kneels with it. Earlier CI failed the whole sequence of both knees with support and acceleration errors, and that finding is open between Motions data and Kinematics. `AutoMovieMotionKneel.test.ts` reads the weights of both feet apart and one name for each drawn quantity of `form` and for the lean. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true
