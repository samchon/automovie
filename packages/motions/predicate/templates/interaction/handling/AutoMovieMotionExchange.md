# src/templates/interaction/handling/AutoMovieMotionExchange.ts#AutoMovieMotionExchange.handOver

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The giver holds the thing out by `AutoMovieMotionReach.bring`. When the other one takes it, `AutoMovieMotionContact.handOver` changes the holder, with `AutoMovieMotionClosing.close` for the fingers that close and `AutoMovieMotionPosture.show` for those that open.

The authored answer selects the branch. Somebody who declines leaves the thing with the giver by `AutoMovieMotionContact.hold`. Somebody who stops it does the same and raises a hand by `bring`.

The receiver arrives with the offer, because it names that arrival, and both hold the thing until `leaves`. A dwell of 0 is passed on as 0, so the change happens at one moment.

In `src/templates/interaction/handling/AutoMovieMotionExchange.test.ts`, "a thing that is taken goes with the partner, and the giver comes back, balanced %s" fails if either hand leaves the thing between the offer and `leaves`. "a balanced recipient takes over at the offer without a dwell" fails if a dwell of 0 opens a gap. "a thing that is not taken stays with the giver" fails if either refusal moves the thing or if a decliner moves.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionExchange.ts#AutoMovieMotionExchange.handshake

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both hands meet by `AutoMovieMotionContact.hold`, and the fingers close by `AutoMovieMotionClosing.close`. An offered hand is `AutoMovieMotionReach.bring`, and the shake is `AutoMovieMotionPosture.layOver` with one sine.

An offer that is shaken has two calls of `bring`, before `closed` and after it, so that the shake is not pulled back to the offered place. Both name the same end, target, hold and approach.

`contact`, `closed`, `shaken` and `leaves` count authored durations, and an answer without a shake lets `shaken` fall on `closed`. A refusal states the offer and its return alone. Amplitude, period and direction of the shake are authored.

In `src/templates/interaction/handling/AutoMovieMotionExchange.test.ts`, "two ends meet, stay together through the shake and part" fails if the hands separate during the shake or if its height differs from the authored wave. "two ends that nobody offers clasp and part without a shake while a jaw of one closes on the other" fails if an absent offer or shake is filled in. "an end that is refused stays offered for its time and goes back" fails if a refusal moves the partner.

- satisfied: true
