# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.give

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

One sign is stated by public calls alone. A sign that goes to its poses once uses `AutoMovieMotionGesture.gesture`. Several passes use `AutoMovieMotionReach.repeat` for the hands and `AutoMovieMotionPassage.repeat` for fingers and joints. Hands that stay together use `AutoMovieMotionContact.rest`, a shape or a joint that stays `AutoMovieMotionPosture.show` or `play`, the gaze `AutoMovieMotionAttention.eyes`, and the way home `AutoMovieMotionReach.bring`.

The named sign is a row of authored poses: places in arm lengths, digits, joints and a face. `posed` names each quantity once and gives the other hand the mirrored pose where the row says that both do it. The far pose lies halfway between two visits to the near one, which `visitAt` declares as an offset.

A joint that a pose does not name is keyed at 0, because these values are offsets from rest. An authored `keep` below 1 lets later visits fade: each key declares the power of that share, and the reader resolves it.

Whether a pose is held as a contact, repeated or keyed follows from the authored number of passes, the stay and the poses. No pose is sampled.

In `src/templates/expression/expressive/AutoMovieMotionSign.test.ts`, "a sign that comes back fades by one more authored share each time and is mirrored for a right hand, both as declared factors" fails if a key holds a product instead of its factors. "a drawn quantity of a sign has one name at every visit and in both hands" fails if a visit or a hand draws again. "a counted nod reads the two authored bends independently of its pass count" fails if the passes are written out one by one. "passes=0 without ends emits no far-only shape or dangling stroke1 reference" fails if a pose that the sign does not visit is read.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.phrase

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A phrase goes through the same assembly as one sign, with a numbered set of calls for each sign and its hands coming home once, by `AutoMovieMotionReach.bring`, after the last.

Joints and face run through all signs in one `AutoMovieMotionPosture.play`. Every visit of every sign is a key there, so a channel that changes in one sign and stays in the next has one continuous row. A sign that does not name the channel keys it at 0. Channels that never change within a sign have a row of their own.

Each sign counts from the moment at which the one before was left. The order, the passes, the stay and the way home are authored, and no transition is chosen by a distance between two poses.

In `src/templates/expression/expressive/AutoMovieMotionSign.test.ts`, "the signs of a phrase come one after the other, and only a sign with a hand moves one" fails if a sign does not count from the end of the one before. "another sign can move the neck without freeing it during %i head cycles" fails if a sign leaves out a channel that another one moves. "a final tilt returns the raised palms to where they stood exactly once (both %s)" fails if the hands come home twice or not at all.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.point

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Pointing is one `AutoMovieMotionGesture.gesture` with a single stroke: the hand in the shape for an index finger, a thumb, a gun or a palm, and aims toward the target. Only a thumb has a place, the height of the chest, with the other directions open.

The aim states that the axis of the hand looks at the target within the authored angle. An open palm has a second aim that turns it up toward a place above it, moved by the authored shift. Both are inputs of the gesture, and the direction exists only in the public aim.

The hand goes back to its held place at the authored time, or stays with `null`. How the shoulder and elbow reach the line is left to the compiler.

In `src/templates/expression/expressive/AutoMovieMotionSign.test.ts`, "pointing with the %s aims its own end at the place" fails if a shape aims by another part or if anything but a palm gets a second aim. "a pointing thumb shows the %s hand at chest height without fixing its reach" fails if an open direction is held. "pointing with an open palm aims world-up via an aligned palm frame" fails if the upward direction is not the authored shift.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.size

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Showing a size is one `AutoMovieMotionGesture.gesture`: both palms face each other at the authored distance, one stroke for each size, and both return together.

The distance is a declared length that each hand gets with its half and its sign, about an authored middle. The second hand arrives home with the first, because it names the arrival of that return.

A size that changes is a further stroke with its own authored time. The function does not measure the thing whose size is shown.

In `src/templates/expression/expressive/AutoMovieMotionSign.test.ts`, "a size is half of its metres to each side of the chest, and passes to the next one without a rest" fails if a palm gets another share or the wrong side. "point and a single size return to the stated palms unless asked to stay" fails if a size without a second one states a further stroke, or if `null` brings the hands back.

- satisfied: true
