# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.pickUp

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionContact.handOver` passes the thing from its place to the holder. `AutoMovieMotionClosing.close` closes the fingers in the same time, and `AutoMovieMotionReach.bring` carries it on.

The place is the giver of that primitive. `leaving` turns its site to face the thing and copies the authored clearance into its end. A place that is `null` is held by another statement of the author.

`contact` and `lifts` are the moments of the change, and `end` is the arrival of the carried thing, or `lifts` without a way. With an open stay and a grip that ends, the carried place ends with the grip.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a thing is lifted straight off its place, carried and put down elsewhere, with bars of %d m until %d s" fails if the clearance or a moment is changed. "a thing whose stay is not stated is kept where it is carried for as long as it is held" fails if the carried place outlasts the grip. "a thing whose holder lets go on the way keeps the speed that it has" fails if the end of the grip states a speed.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.takeFromCarrier

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

This is `AutoMovieMotionHandling.pickUp` with three fields set to `null`: no place that bears the thing, no way behind it and no stay.

What carries the thing goes on doing so by a statement of the author. Every other input passes through unchanged, and so do the moments. `end` is therefore the moment at which the grip bears.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a thing is taken where it stays and then drawn along the way that is left open, bearing %s" fails if taking hold moves the thing or `end` leaves the bearing moment. "a thing is taken while a member closes on what it lies on, is drawn free of it and is let go there" fails if the closing members or the stated hold are lost on the way to `pickUp`.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.putDown

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionContact.handOver` passes the thing from the hand to its place. The fingers open by `AutoMovieMotionPosture.show` from `contact` on, and the hand goes back by `AutoMovieMotionReach.bring` from `leaves` on.

The place is the receiver, with its site turned to the thing by `AutoMovieMotionFrame.facing` and the authored clearance at its begin. The holder may be `null`, and opening and return may be left out.

The thing stays on the place for the authored time or open. Whether it stands safely there is not judged here.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a member opens when a thing comes to its place, and the thing stays there, bearing %s" fails if the fingers open at another moment than `contact`, or if the thing leaves its place. "a thing is lifted straight off its place, carried and put down elsewhere, with bars of %d m until %d s" fails if the hand sets out for its return before `leaves`.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.putDownAperture

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It is the assembly of `putDown` with `AutoMovieMotionReach.through` before it, which leads the thing through the authored places before, in and behind the opening.

The approach to the final place starts at the end of that way, and `seated` counts the authored arrival from there. The places in the opening are frames that the author states.

The function neither reads the shape of the opening nor tests whether the thing fits. A way that does not fit stays declared for the compiler to report.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a thing passes two openings on the way to its place, and the hand goes back" fails if a stated place is skipped or reordered. "a holder that the act states leads a thing through an opening, and a member opens as it comes to its place" fails if the arrival is not counted from the last opening.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.drawFromCarrier

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The carrier guides the thing by `AutoMovieMotionContact.hold` until it is free. `AutoMovieMotionReach.bring` draws it there and a second one carries it on.

The open directions of the authored guide are the way out. The guide ends at the arrival of the draw, which it names, so no depth is compared to find out when the thing is free.

Without `carry` the act ends at `drawn`.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a thing is taken where it stays and then drawn along the way that is left open, bearing %s" fails if the thing leaves its guide sideways or if the end of the guide pushes it. "a thing is taken while a member closes on what it lies on, is drawn free of it and is let go there" fails if an absent `carry` adds a way.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.ram

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The passage guides the tool by `AutoMovieMotionContact.hold`. `AutoMovieMotionReach.bring` levels its tip with the mouth, leads it home and leads it out. A driven charge has one `hold` in each of its three phases, and `AutoMovieMotionPosture.follow` ties its depth to that of the tool.

The tie is a public table with the two authored rows of depths. The tool is its leader and the charge its follower, so the charge has no time of its own. The function does not interpolate the rows.

`passageJoin` hands the same guide to the three phases under shared names. The last phase begins with the wish that the tool is home. If the act is called off before that, the wish never begins, and neither does the deposit. No condition is evaluated here.

The step at the mouth is stated only for places that the guide leaves open. Without a charge its calls are left out.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a tool goes into a passage, leaves what it drove there and comes out" fails if the charge follows a clock of its own instead of the tool. "a drive that is called off $when" fails if a cut before `home` leaves a deposit, or if one after it removes the deposit. "a tool goes home in a passage in which nothing lies, weighted stance %s" fails if an absent charge still states something.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.feed

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The thing waits, rides and stays by three calls of `AutoMovieMotionContact.hold`, and `AutoMovieMotionPosture.follow` ties the open directions of the ride to the member that moves it.

Each direction in `tracks` becomes one public table with the authored rows. The member, a joint or a direction of a relation, is the leader of all of them. The value between two rows is left to the compiler.

At `home` the last hold keeps the place that the thing then has, by the public kept direction of `AutoMovieMotionFrame.kept`. A member that stops between two rows therefore leaves it where it is, and no end value is written from the table. A stay of 0 leaves that hold out.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "a feed ties each direction that follows its member by its own rows, and states no stay of no length" fails if a row is changed or interpolated, or if a stay of 0 is stated. "the feed keeps its actual stop as the driver moves from $from through $to to $next" fails if the last hold takes its place from the table instead of from the thing.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.bring

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each frame with its mark is one `AutoMovieMotionReach.bring`. Nothing else is stated beside the clock.

Every frame arrives at its own authored time and stays until the common `end`. `brought` is bounded to come after all arrivals, and the compiler finds which is the last. The stay counts from there.

`src/templates/interaction/handling/AutoMovieMotionHandling.test.ts#two ends are at their marks together, whichever comes first` gives the first frame the earlier arrival. It fails if `brought` takes a frame by its position in the list, or if the early one does not wait at its mark.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.pour

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Pouring is `AutoMovieMotionReach.bring` three times with one target: the lip over the mouth, upright, then tipped, then upright again.

The target is the mouth, moved up by the authored gap. Both attitudes are authored directions. The tipped lip stays for the authored flow, and the last call begins when it ends.

How much runs out is not worked out from the angle. What is in the vessel is loose matter of its rig, and the compiler lets it run.

`src/templates/interaction/handling/AutoMovieMotionHandling.test.ts#a lip is over the mouth upright, tipped and upright again, bearing %s` measures the lip at the five moments. It fails if the lip leaves its place over the mouth while it turns, if an attitude differs from the stated one, or if a part does not begin where the one before ends.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.play

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each voice is one `AutoMovieMotionContact.press` with its authored places and times. What holds the instrument is one `AutoMovieMotionContact.bear` until the last voice has ended.

The stance is stated at the first touch of the first voice in the list. That is the documented meaning of the order, also where another voice begins earlier. `end` is bounded to come after every voice.

The score and the fingering are inputs. The function does not sort the notes and assigns no finger.

In `src/templates/interaction/handling/AutoMovieMotionHandling.test.ts`, "the first listed voice sets the stance even when the other plays earlier" lists two voices in both orders. It fails if the template compares their seconds or orders them itself. "a second hand bears a thing while the first one plays beside it with %d N" fails if the support ends before the last voice.

- satisfied: true
