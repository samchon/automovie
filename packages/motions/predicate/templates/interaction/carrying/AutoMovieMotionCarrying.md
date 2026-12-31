# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The thing goes along its surface by `AutoMovieMotionContact.slide`, and every hand on it holds by `AutoMovieMotionContact.hold` until the slide is over.

The way over the surface, its time and the directions that stay closed are authored. `AutoMovieMotionFrame.facing` turns the site of the thing to the surface. The hands get no way of their own and follow through their holds.

No friction and no push is worked out. `end` is the end of the slide.

In `src/templates/interaction/carrying/AutoMovieMotionCarrying.test.ts`, "a load slides along the surface and takes both holders along" fails if a hand lets go or stays behind during the slide, and the "slideOnSurface covers load, friction …" cases fail if a stated friction, stance or empty list of grips is lost.

- satisfied: true

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.turn

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Turning on the spot with a load is `AutoMovieMotionPassage.turn` beside one `AutoMovieMotionContact.hold` for each grip.

The steps, their number and the angle belong to the input of the turn and pass through whole. The begin of the act replaces a start in that input, and the cut belongs to the act.

The grips last until the turn ends. The act states nothing about where the load swings.

In `src/templates/interaction/carrying/AutoMovieMotionCarrying.test.ts`, "a load turns with the body that holds it" fails if the load does not go round with its holder, and "turn covers in-between motion, empty grips, and a second holder" fails if a second grip or a turn without a grip changes the turn.

- satisfied: true

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carry

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Walking with a load is `AutoMovieMotionPassage.steps`, an `AutoMovieMotionContact.hold` for each grip, and `AutoMovieMotionReach.bring` once for how the load is kept and once for where it arrives.

The footfalls and their supports are authored in `steps`. The arrival of the load names the end of the walk, so it is there with the last step and needs no estimate of the way.

`keeps` and `arrival` may be `null`. The load is then led by the grips alone, and no place is put in for it.

In `src/templates/interaction/carrying/AutoMovieMotionCarrying.test.ts`, the "a load that hangs from a walker goes along and stays level" cases fail if the load falls behind the steps or loses its kept bearing, and "carry covers stated arrival, keeps: null, and several holders" fails if the arrival misses the end of the walk or a grip of several is lost.

- satisfied: true

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A body with hanging loads stands by `AutoMovieMotionContact.bear` or walks by `AutoMovieMotionPassage.steps`, as the authored type says. Each load has a hold, a kept place by `AutoMovieMotionReach.bring` and a limb by `AutoMovieMotionPosture.show`, or any of them.

All three last until the standing or walking ends. A part that is `null` states nothing.

How the load swings follows from its joints and its weight in the compiler. This function has no pendulum and reads no speed of the walk.

In `src/templates/interaction/carrying/AutoMovieMotionCarrying.test.ts`, the "a load that hangs from a walker goes along and stays level" cases fail if a walking load loses its hold, "one load is kept at its place and another one hangs from a stated limb" fails if a load is given the part of the other one, and "carryHang covers grip: null held by an external statement" fails if a `null` grip states a hold.

- satisfied: true
