# src/templates/archery/AutoMovieMotionShooting.ts#AutoMovieMotionShooting.drawBow

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every drawing hand holds the string by `AutoMovieMotionContact.hold`. An anchor is `AutoMovieMotionReach.bring` or, where it is laid on the skin, `AutoMovieMotionContact.rest`. Raised ends use `bring`, and eyes and the line of the arrow `AutoMovieMotionReach.look`.

Two authored fields select how the hand comes to the string. With `lead` 0 and no other hold while drawing, the hold itself leads it there. Otherwise a separate `bring` leads it with the hold and tolerance of the approach, and the hold begins at `contact` with the hold for the draw. Both name one set of frames.

How far the string comes follows from the anchor and the weapon in the compiler. No draw length is read here. `contact`, `drawn` and `end` are authored counts, and `holds` is the authored moment at which the string is let go.

In `src/templates/archery/AutoMovieMotionShooting.test.ts`, "an end takes the string, draws it to its anchor and lets it go, lead %i" plays both ways of coming to the string. It fails if the string moves before `contact` or the hand leaves it. "a hand that takes the string and the hold that follows read one drawn grip" fails if the approach and the hold name different frames. "drawBow covers aims, laid anchor, holds: null, and stated stance, within %s degrees" fails if the anchor on the skin does not set the draw.

- satisfied: true

# src/templates/archery/AutoMovieMotionShooting.ts#AutoMovieMotionShooting.shoot

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Kept sights are `AutoMovieMotionReach.bring`, the trigger is `AutoMovieMotionContact.drive`, and each joint that sends the shot off, as well as each spring, is `AutoMovieMotionPosture.show`. What holds a shot is `AutoMovieMotionContact.hold` until `launch`, its flight `AutoMovieMotionStrike.send`, and each kick `AutoMovieMotionYield.give`.

Every input of a list becomes one call, numbered in its order. An absent trigger, grip or flight leaves that call out and states nothing in its place.

`break` and `launch` count the authored delay and lock time, and `end` comes with the last end that has recovered. The speed of the shot, the size of the kick and the values of the driving joints are authored. Nothing derives one from another.

In `src/templates/archery/AutoMovieMotionShooting.test.ts`, "each of %i drives is a posture of its own from the break to the launch, in the stated order" fails if a drive is joined with another, reordered or given another value. "a string sends its shot off with the stated speed %s" fails if an absent speed is made up. "what holds the weapon gives way at the launch by the stated size and comes back" fails if the kick has another size than the authored one.

- satisfied: true
