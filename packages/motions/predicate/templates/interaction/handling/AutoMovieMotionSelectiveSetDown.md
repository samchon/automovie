# src/templates/interaction/handling/AutoMovieMotionSelectiveSetDown.ts#AutoMovieMotionSelectiveSetDown.stage

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

One hand takes two things and puts one of them down. That is `AutoMovieMotionHandling.pickUp`, `AutoMovieMotionFingerActs.regrasp`, a second `pickUp` and `AutoMovieMotionHandling.putDown`, in this order, each from the end of the one before.

The first grip lasts until the thing is stowed, and the second until the other is set down. Both name these moments of the later calls. The put-down has no grip of its own, since the second pick-up still holds the thing.

Where the hand opens for the put-down and closes on the thing as a whole, the closing is a separate `AutoMovieMotionClosing.close` that ends when the thing lies there. Otherwise the pick-up closes the fingers itself. The authored fields decide between both.

One shared cut calls off every part. No free finger is looked for: which member keeps the first thing is authored.

In `src/templates/interaction/handling/AutoMovieMotionSelectiveSetDown.test.ts`, "a jaw of the holder closes on each thing, and what keeps the first one lets it go in the end, %s" goes through both ways of closing. It fails if the second grip ends before the release or if the first thing leaves its stow. "a drawn end calls off every part of the act at one moment" fails if one of the five parts draws its own end.

- satisfied: true
