# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.supportOnClock

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The feet, hands or back that bear the body are listed from one instant to the next, with the postures passed on the way. The path of the hips, the balance and the flight between two supports are solved by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is a type name around the author's rows. Unlike its neighbour `support` it does not even choose between two forms.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A hop is played on two bodies: soles off the floor in the flight, free fall in the height of the mass, and a landing on both feet. Stances on hands or the back, and one that cannot be balanced, are not played here.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.brace

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An instant, what is met and where it comes from make the stance. Its width, its depth and the balance against the force are found for the body. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author's pads and direction are only separated from each other.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies the stance is lower and wider than the hips by a share of their width before a push comes from ahead, and the soles then stay. Other kinds of load and another direction are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.carEntry

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The contacts of a person who gets into a seat are listed for either side of the seat and for the foot or the seat first. Hips and legs move in the compiler. The list itself is that of one kind of vehicle, since a goal for each contact without its order waits for the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The four phases have the author's seconds, and who enters first is the author's too. The mirror image is the same function with the sides exchanged.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The car suite plays the driver through the door with the foot and with the seat first, and reads when each foot lands. It has one body and one car.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.climb

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A route, the hands and a window are named. Holds, reaches and the rhythm of the moves are planned on that route. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Rungs are not counted.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Its unit test covers only the traverse built on it. The ladder, tree and apparatus templates climb with it. None of them reads a hold in this suite, and no second body climbs here.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.coast

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Pushing off, drifting and catching are stated for a weightless body. The drift between them is a straight line of the free body. The compiler refuses the kind today; the `@todo` at the function waits for a free body that goes from one contact to the next.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The spin is given and not worked out.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies push off with both feet and drift the way of the push's speed, up and ahead, with nothing under the soles; the case fails until the compiler plays the kind. The spin and a catch at the end are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawl

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Which way the chest faces, what bears and how far it goes describe a crawl. The order and the place of each hand and knee are planned. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A distance is not divided into strides.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The crab walk built on it is played on two bodies. A crawl with the chest down, on the knees or with another pairing is not played here.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawlDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The instants and the final posture of going down are given. The hands' landing places are the compiler's. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No field is filled in for the author.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies the hands come from the air to the floor at `palms` and stay, and the hips sink. Only the posture on all fours is played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.dip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The hips sink to a depth over feet that stay, and rise again. The legs bend as this body needs.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is footwork with an empty list of steps.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies the hips are lower by the stated depth at the deepest instant and back at the end over soles that stay, and a second preparation gives the same root. A depth past what the legs can bend is not tried.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.entered

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The body stays as the action found it. The entered posture is read by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A requirement on the entry may be added and is not checked here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies a seated, a kneeling and a lying performer keep hips and neck in place for the whole hold, and a standing one is refused wherever another entry is required. A standing body holds its root too.

- satisfied: true

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.enteredStanding

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The entry is kept, and it has to be one that stands or is about to.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The difference from `entered` is the word alone.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

It is played in the same test as `entered`, with the root held, on one body. An entry that does not stand is not tried.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.fly

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A route in the air, a window and a landing are stated. The body's place between the points is left to the compiler, which refuses the kind today; the `@todo` at the function waits for a body that hangs on a led line.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Not even the speed is given here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies the root goes the whole route forward and up, with the feet off the floor and an airborne end; the case fails until the compiler flies a body. A route with a bend and a landing are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.footwork

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Footfalls with their instants and targets are listed. The hips, the swing of the legs and the balance between them are solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The list is not completed with steps the author did not write.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies one footfall lands ahead by the stated length while the other sole stays, and the hips follow. The height of the swing, the left foot and a second step are not read.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.getUp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The author's route of floor stances becomes a list of supports, and the postures between them are keys. The compiler keeps a contact that two stances share.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

For each named stance a table says what bears, as in the cited study, and the author's own `bearing` takes its place where the stance bears otherwise. Lead and trail only say which side is meant.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies sit, squat and stand up from the floor, with the seat bearing at the first and free at the last. The other leading side and the half kneel are not played, and an own bearing is only declared.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.glide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

What the feet stand on, with its path and strokes, gives the movement of the body. Lean and speed are the compiler's. It plays only a slide on the body that ends a flight and refuses a deck under the feet; the `@todo` at the function waits for that.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The deck's path is not sampled.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The sliding body in the shared test goes through it. Boards and skates are ridden by the vehicle-riding template. No film of this suite reads the deck under the feet.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.hang

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Stances with their holds and instants are listed. The body hangs below them as gravity and the grips allow. The compiler refuses the kind today; the `@todo` at the function waits for contacts that are planned from goals under balance.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It keeps the author's order of holds.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies grip a bar of their own height with both hands and hang with the mass under it and the feet free; the case fails until the compiler plays the kind. One hand, and a second stance after the first, are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.kneel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Kneeling goes on. The entered knees bear, as the compiler finds them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The base the performer must be on is named and nothing else is asked.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

After a kneel on one knee two bodies keep hips and neck in place and end kneeling. A standing body is refused.

- satisfied: true

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.kneelDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Feet and knees are contacts with their own windows, and the hands may rest on the thighs. The way down is to be solved over these contacts. The compiler does not bring the weight over the standing foot before the other leaves, so the balance refuses it; the `@todo` at the function waits for supports that take the weight first.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Which foot steps back follows from the lead. The windows are the author's instants.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On either side and on two bodies the leading knee reaches the floor when it is told, stays there, and the other sole does not move; the case fails until the weight is shifted first. The posture of the trunk and another floor are not read.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lap

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The other performer's thighs are the seat. Their place is looked up on that performer.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The seat is a named place of the partner. Lean and rest are the author's; without them `SEAT_LEAN` bends the trunk, one angle for every body, which waits for the engine as it does in `sitDown`.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A small body sits on a larger one and a larger on a smaller, with the seat on the partner from the contact on and the hips above theirs. The lean and the rest are compared in the declaration alone.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lie

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The body goes on lying as it was entered.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The one condition is that the entered base is a lying one.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies that have lain down keep hips and neck in place and end lying. A standing body is refused.

- satisfied: true

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Postures on the way to the floor are listed with their instants. The contacts at each of them are the compiler's. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The order is the author's and is not checked against a study.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies go over the knees and one hip onto the back, which bears from `supine` on; the case fails until such contacts are planned. Another route and the other side are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieOn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Bed, edge and position are named for getting in or out. The turn over the edge is solved on that surface. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The direction is one field and is not reversed here by a list of its own.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies, each on a bed of its height, lie down from the edge and come back to it, with the back on the bed and then free, and the seat bearing again. The other edge and the other positions are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lower

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A low goal for a palm, a hand that braces and a strategy are given. How the knees and the back share the way is left to the compiler, which refuses the kind today; the `@todo` at the function waits for contacts that are planned from goals under balance.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The depth is not stated and not computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

With either hand and on two bodies the palm is at the low point at the deepest instant, the hips sink and come back over soles that stay; the case fails until the compiler plays the kind. Only the squat is played, without a hand that braces and without a point out of reach.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureClimb

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A phase gets its length from a climb between two of its events.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No rung count or speed is used.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The traverse along a bar is as long as this length says and has to end where it is told; it fails until the compiler lets a body hang. The length between two events of a climb is not tried.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureRise

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The time that standing up takes becomes a phase's length.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It refers to the rise and holds no second.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies rise from their chair in the lengths up to the seat's release and from there to standing, within 0.5 to 5 seconds in all. The seconds are not compared with a second source.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureScoot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Shifting along a seat gives a phase its length.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The distance stays inside the operation it refers to.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies shift along their chair in the lengths up to the seat's release and from there to its contact, within 0.5 to 5 seconds in all. The seconds are not compared with a second source.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureSwim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A phase lasts as long as a swim, or as a part of it.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Strokes are not multiplied by a rate.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

One cycle and three cycles of a front crawl last as long as this length says on two bodies, and the hand has gone back and forth that often. The seconds of a cycle are not compared with a swimmer's.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureSwing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Half a period of a swing is asked for unless other events are named. Gravity and the body decide how long that is.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The two events `bottom1` and `bottom2` are the definition of the half period.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies the half period between the two turns is compared with that of a rod of the body's length under gravity; it fails until the compiler plays a swing. Other events than the two turns are not tried.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.nestle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A lying body moves until its region meets the partner's, then stays with it. The slide against the other body is left to the compiler, which refuses the kind today; the `@todo` at the function waits for a region that is led against a region.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The gap is passed on, not turned into a displacement.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies slide to a lying partner until the shoulders touch, or stay five centimetres apart; the case fails until the compiler plays the kind. Other regions, and a partner out of reach, are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareCrabWalk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The body settles on hands and feet with the chest up and crawls. The clock has a settling phase and one per count and cycle. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author states the seconds of settling and of one cycle, the count and the lift, and the clock lines them up. The support by feet and diagonal pairs define this crawl.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies come onto their hands and go the stated distance feet first in the stated seconds. More than one cycle, the hands first, the height of the hips and the lift are not read.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareKneelTransition

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One, two or both knees go down and may come up again on the reversed list of phases. The body over them is to be solved. It is built on `kneelDown` and waits with it for supports that take the weight before another leaves.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The same three lengths serve both directions; a rise at another pace is declared with `kneelDown` and its own instants. Where the hands rest, or that they do not, is always stated.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies kneel on one knee and on both and come up again, with the palms on the thighs and with free hands, and the hold lasts as long as stated. The posture of the trunk, the floor and the manner are not read.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareLogRoll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A lying body turns about its length by half turns or to a point. The contact with the floor during the turn is the compiler's. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Half turns are written as turns, and the side gives the sign.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies roll half a turn to their left within the stated seconds and no longer lie on the back. The other side, more turns and a roll to a point are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareRopeTraverse

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A signed way along a line is climbed hand over hand on a clock as long as the climb. Hand places and hook of the legs follow from the style. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The duration is a reference to the climb.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies go hand over hand along a bar, one way and the other, by the stated distance with the feet free; the case fails until the compiler lets a body hang. The styles that hook the legs are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSeating

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Descent, forward pitch, contact and settling are phases, with a crossing of the legs if wanted. The path of the hips to the seat is solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The bend of the trunk on the way down is the author's, or `SEAT_LEAN` where none is stated. That fallback is one angle for every body and seat; the `@todo` at it waits for a descent whose bend follows from the balance over the feet, as that of a rise does.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies on chairs of their own size sit down by it before a rise, a shift and a lap, and it is compared with `sitDown`, whose descent the films read. The crossing of the legs is only declared.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSwing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Two half periods of one swing make its clock, there and back. It is built on `swing` and waits with it for a free body that turns about its grips.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Neither length is a number.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Both lengths are compared with the measured half period, and the events and the amplitude with what was asked. The swing under it is played with a clock of its own, so this clock is not shown to fit the film.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.requireStationarySeatAndFeet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The body stays seated, on the condition that the seat and the feet's support do not move. The compiler refuses it otherwise.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It adds the condition to the seated entry.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies on a chair that stands still keep their place, and a standing one is refused. A moving seat, which should be refused, is not tried.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.ride

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A site carries the body, and shares say how much of its tilt and its acceleration the body follows. The lean at each second is worked out from the site's movement.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The shares are the author's and are not tuned to a vehicle.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

It is admitted here. Rowers of the aquatic crew are played on moving seats with it. The shares of tilt and acceleration are not read.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.roll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One turn over the back is declared with its tuck and its rise. The path of the hips over the rounded back is the compiler's. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Minus one or one turn is the direction.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies roll forward and backward: the hips are over the neck half way, the root has gone at least half a metre the stated way, and the body ends on its feet. The size of the tuck is not read.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.ropeTranslation

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An anchor's frame and velocity describe a rope that is carried along. Its place at a second is evaluated by the entity's course.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The velocity is not integrated here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The entity's declaration is built in the shared test, but no climber hangs from it. Its place at a second is not read.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.route

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A phase lasts as long as a walk.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The path's length is not measured.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies a walk that is given this length ends at its place. The length of a part between two events is not tried.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.scoot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A distance and a side are stated for a seated body whose feet stay. How hips and hands manage it is solved. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The sign is not folded into the distance.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies the hips are five centimetres to the left at the end, seated again, over soles that stay. The right and a distance past the seat are not tried.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.seat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The body goes on sitting as entered.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The condition `seated` is its only content.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies that have sat down keep hips and neck in place and end seated. A standing body is refused.

- satisfied: true

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.settle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A target posture in a live frame, with points on the way, is reached within a window. The path of the body is left to the compiler, which refuses the kind today; the `@todo` at the function waits for a whole posture in a moving frame.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The posture is passed on as it is.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies bring an elbow to 20 and to 45 degrees with the root in place; the case fails until the compiler plays the kind. A frame that moves and points on the way are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.sitDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The feet stay, or go to footrests, while the pelvis takes over the weight at the contact. The descent is solved between those supports.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The bend of the trunk on the way down is the author's, or `SEAT_LEAN` where none is stated. That fallback is one angle for every body and seat; the `@todo` at it waits for a descent whose bend follows from the balance over the feet, as that of a rise does.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies, each on a chair of its own size, the hips come down onto it at the contact over soles that stay, and a larger lean bends the trunk further on the way. Crossed legs, footrests and a seat out of reach are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A body part slides with a first velocity and a friction coefficient. Where it stops is left to the compiler, which plays only the slide that ends a flight; the `@todo` at the function waits for a slide of its own.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The stopping distance is not calculated here, although two numbers would do.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

At one and at two metres a second two bodies stop where friction has used up their speed and stay there with the soles down; the case fails until the compiler plays the kind. Another part of the body and another friction are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.stand

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Quiet standing with a sway of stated size is asked for. The sway itself is generated from the seed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It has no default for the sway.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A body keeps its root where the sway is zero, and three times the stated sway is three times the spread over thirty seconds. That is one body, and another seed is not tried.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.standUp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The instants and what the hands push on are named for a person who rises from a seat. Bending forward and the shift of weight are the compiler's. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No instant is derived from another.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies leave the seat between the two instants and end on their feet, higher by the stated least, over soles that stay. Hands that push on an armrest are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.support

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Any parts of the body bear over windows of their own, or stances follow each other with their move times. Hips and balance are solved over them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It chooses between two forms by looking at which fields are there.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Other suites play two planted feet through it, and further forms are admitted here. A body on hands or on one foot is not played in this suite.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.swim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Stroke, path, water height and window are given. The rhythm of arms and legs and the speed belong to the stroke in the compiler. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The number of strokes on a path is not worked out.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies take the hand from ahead of the shoulder back to the hip as often as the cycles say and end immersed. The other strokes, a path and the height of the water are not read.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.swing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Grips, an amplitude and a window are stated. The body falls and rises about the grips as gravity has it. The compiler refuses the kind today; the `@todo` at the function waits for a free body that turns about its grips.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The period is absent, since it is a result.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies hang 30 degrees out at each turn and straight down between them, with both grips held; the case fails until the compiler plays the kind. Another amplitude and the draw forward are not played.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.travel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The arrival, points on the way, pace and gait describe a walk or a run. Every footfall is planned by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The path is not cut into steps here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies a straight walk ends standing within five centimetres of its goal and lasts as a walk does. Points on the way, the lead foot and the stated steps are declared and not read.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.tumble

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An axis, signed turns and a window are stated for a body that turns over the ground. Contact, height and travel follow from its shape. The compiler has a kind of its own for this one act, while the outcome is contacts with goals under balance; it waits for contacts that are planned from such goals.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Turns stay turns.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Rolls that call it are admitted. It has neither a test nor a template of its own name. The turns are not read.

- satisfied: false
