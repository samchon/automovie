# src/templates/interaction/handling/AutoMovieMotionPropActs.ts#AutoMovieMotionPropActs.release

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A thing is held by `AutoMovieMotionContact.hold` until the authored moment, and the fingers open by `AutoMovieMotionPosture.show` from then on.

After that nothing here holds or leads the thing. Its fall belongs to the compiler. The stance is asked for at `open`, and the act ends the authored time later.

Without `opens` no posture of the hand is stated.

In `src/templates/interaction/handling/AutoMovieMotionPropActs.test.ts`, "a thing that is let go at %d m/s goes on by its weight alone" fails if a statement leads the thing after `open`. "a release preserves the moving wrist's hold and the passenger's world velocity through recovery" fails if the hold lasts beyond that moment or the release changes the speed. "a member opens when a thing is let go, bearing %s" fails if the member opens at another moment.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionPropActs.ts#AutoMovieMotionPropActs.pushPull

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hands at a load are one `AutoMovieMotionPassage.ride` with the handles as its seats. A load that travels gives the ride its authored way, and `AutoMovieMotionPassage.steps` walks beside it from the contact on. Returns are `AutoMovieMotionReach.bring`.

A load that is only pressed has no way, and the ride lasts the authored time. One that travels lasts until the last step, because it names the end of the walk.

The bearings of the stance end at the contact where the steps take over, and otherwise with the act. Neither the push nor the resistance of the load is worked out.

In `src/templates/interaction/handling/AutoMovieMotionPropActs.test.ts`, "a load that stays is pressed for its time, and the end comes back, bearing %s" fails if a pressed load gets another duration. "a load goes its way, and what steps behind it goes along" fails if the release is not the end of the walk or if the walker and the load drift apart. "two ends press a load together" fails if a handle is dropped.

- satisfied: true
