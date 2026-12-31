# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.pickUp

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionContact.handOver` passes the thing from its place to the holder. `AutoMovieMotionClosing.close` closes the fingers in the same time, and `AutoMovieMotionReach.bring` carries it on.

The place is the giver of that primitive. `leaving` turns its site to face the thing and copies the authored clearance into its end. A place that is `null` is held by another statement of the author.

`contact` and `lifts` are the moments of the change, and `end` is the arrival of the carried thing, or `lifts` without a way. With an open stay and a grip that ends, the carried place ends with the grip.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a thing is lifted straight off its place, carried and put down elsewhere, with bars of %d m until %d s" checks clearance and timing with bar lengths of 0.45 and 0.6 m at 5 s and 0.525 m at 4.25 and 6 s.

`src/templates/interaction/handling/AutoMovieMotionHandling.test.ts#a thing whose stay is not stated is kept where it is carried for as long as it is held` detects a stay that outlasts the grip. `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts#a thing whose holder lets go on the way keeps the speed that it has` detects an imposed release speed.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.takeFromCarrier

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

This is `AutoMovieMotionHandling.pickUp` with three fields set to `null`: no place that bears the thing, no way behind it and no stay.

What carries the thing goes on doing so by a statement of the author. Every other input passes through unchanged, and so do the moments. `end` is therefore the moment at which the grip bears.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a thing is taken where it stays and then drawn along the way that is left open, bearing %s" checks with `bearing` both `false` and `true` that taking hold leaves the thing in place and that `end` coincides with the grip taking the load.

`src/templates/interaction/handling/AutoMovieMotionHandling.test.ts#a thing is taken while a member closes on what it lies on, is drawn free of it and is let go there` detects a lost closing member or hold in the call to `pickUp`.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.putDown

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionContact.handOver` passes the thing from the hand to its place. The fingers open by `AutoMovieMotionPosture.show` from `contact` on, and the hand goes back by `AutoMovieMotionReach.bring` from `leaves` on.

The place is the receiver, with its site turned to the thing by `AutoMovieMotionFrame.facing` and the authored clearance at its begin. The holder may be `null`, and opening and return may be left out.

The thing stays on the place for the authored time or open. Whether it stands safely there is not judged here.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a member opens when a thing comes to its place, and the thing stays there, bearing %s" checks that opening starts at `contact` and the thing stays in place with `bearing` set to `false` and `true`. "a thing is lifted straight off its place, carried and put down elsewhere, with bars of %d m until %d s" detects a return before `leaves` for the four length and time pairs (0.45, 5), (0.6, 5), (0.525, 4.25) and (0.525, 6).

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.putDownAperture

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It is the assembly of `putDown` with `AutoMovieMotionReach.through` before it, which leads the thing through the authored places before, in and behind the opening.

The approach to the final place starts at the end of that way, and `seated` counts the authored arrival from there. The places in the opening are frames that the author states.

The function neither reads the shape of the opening nor tests whether the thing fits. A way that does not fit stays declared for the compiler to report.

`src/templates/interaction/handling/AutoMovieMotionHandling.test.ts#a thing passes two openings on the way to its place, and the hand goes back` detects a skipped or reordered place. `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts#a holder that the act states leads a thing through an opening, and a member opens as it comes to its place` checks that arrival counts from the last opening.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.drawFromCarrier

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The carrier guides the thing by `AutoMovieMotionContact.hold` until it is free. `AutoMovieMotionReach.bring` draws it there and a second one carries it on.

The open directions of the authored guide are the way out. The guide ends at the arrival of the draw, which it names, so no depth is compared to find out when the thing is free.

Without `carry` the act ends at `drawn`.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a thing is taken where it stays and then drawn along the way that is left open, bearing %s" detects sideways motion or a push at release for both `false` and `true` values of `bearing`.

`src/templates/interaction/handling/AutoMovieMotionHandling.test.ts#a thing is taken while a member closes on what it lies on, is drawn free of it and is let go there` detects an extra movement when `carry` is absent.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.ram

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The passage guides the tool by `AutoMovieMotionContact.hold`. `AutoMovieMotionReach.bring` levels its tip with the mouth, leads it home and leads it out. A driven charge has one `hold` in each of its three phases, and `AutoMovieMotionPosture.follow` ties its depth to that of the tool.

The tie is a public table with the two authored rows of depths. The tool is its leader and the charge its follower, so the charge has no time of its own. The function does not interpolate the rows.

`passageJoin` hands the same guide to the three phases under shared names. The last phase begins with the wish that the tool is home. If the act is called off before that, the wish never begins, and neither does the deposit. No condition is evaluated here.

The step at the mouth is stated only for places that the guide leaves open. Without a charge its calls are left out.

`src/templates/interaction/handling/AutoMovieMotionHandling.test.ts#a tool goes into a passage, leaves what it drove there and comes out` detects a charge that follows a separate clock.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a drive that is called off $when" checks cuts before and after `home` for a premature or missing deposit. "a tool goes home in a passage in which nothing lies, weighted stance %s" checks that an empty passage produces no charge statements with `weighted` set to `false` and `true`.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.feed

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The thing waits, rides and stays by three calls of `AutoMovieMotionContact.hold`, and `AutoMovieMotionPosture.follow` ties the open directions of the ride to the member that moves it.

Each direction in `tracks` becomes one public table with the authored rows. The member, a joint or a direction of a relation, is the leader of all of them. The value between two rows is left to the compiler.

At `home` the last hold keeps the place that the thing then has, by the public kept direction of `AutoMovieMotionFrame.kept`. A member that stops between two rows therefore leaves it where it is, and no end value is written from the table. A stay of 0 leaves that hold out.

`src/templates/interaction/handling/AutoMovieMotionHandling.test.ts#a feed ties each direction that follows its member by its own rows, and states no stay of no length` detects an altered or interpolated row and an unwanted zero-length stay.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "the feed keeps its actual stop as the driver moves from $from through $to to $next" checks that the hold keeps the position reached at the stop as the driver continues to its next value.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.bring

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each frame with its mark is one `AutoMovieMotionReach.bring`. Nothing else is stated beside the clock.

Every frame arrives at its own authored time and stays until the common `end`. `brought` is bounded to come after all arrivals, and the compiler finds which is the last. The stay counts from there.

`src/templates/interaction/handling/AutoMovieMotionHandling.test.ts#two ends are at their marks together, whichever comes first` gives the first frame the earlier arrival. It fails if `brought` takes a frame by its position in the list, or if the early one does not wait at its mark.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.pour

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`pour` shares the lip and mouth references, the gap and the upright directions across the three movements. Its local `over` passes the gap to `AutoMovieMotionFrame.beside` on the mouth's Y axis. Each call to `src/internal/statement/brought.ts#brought` passes that target to `src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.bring`.

`comes` starts upright movement at `begin`. Its arrival starts `tips`, which holds the tipped attitude for `flow`. Its end starts `rights` with the original upright directions. The four public beats reference these arrivals and the end of the hold. `src/internal/statement/borne.ts#borne` takes the stance and the reference to `end`. The template supplies no elapsed-time sum, solved pose or liquid volume.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a lip is over the mouth upright, tipped and upright again, bearing %s" runs with `bearing` set to `false` and `true`. Both cases check the lip position and tilt at five instants, including the middle of the pour. They check the timing and order of all four beats and the continuity of the jug and lip at each beat. With `bearing` set to `true`, the test also checks that the jug stays at its declared support.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.play

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each voice is one `AutoMovieMotionContact.press` with its authored places and times. What holds the instrument is one `AutoMovieMotionContact.bear` until the last voice has ended.

The stance is stated at the first touch of the first voice in the list. That is the documented meaning of the order, also where another voice begins earlier. `end` is bounded to come after every voice.

The score and the fingering are inputs. The function does not sort the notes and assigns no finger.

`src/templates/interaction/handling/AutoMovieMotionHandling.test.ts#the first listed voice sets the stance even when the other plays earlier` lists two voices in both orders to detect sorting by touch time.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a second hand bears a thing while the first one plays beside it with %d N" checks at 5 and 20 N that support lasts through the last voice.

- satisfied: true
