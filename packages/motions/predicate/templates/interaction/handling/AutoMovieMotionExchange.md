# src/templates/interaction/handling/AutoMovieMotionExchange.ts#AutoMovieMotionExchange.handOver

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The giver holds the thing out by `AutoMovieMotionReach.bring`. When the other one takes it, `AutoMovieMotionContact.handOver` changes the holder, with `AutoMovieMotionClosing.close` for the fingers that close and `AutoMovieMotionPosture.show` for those that open.

The authored answer selects the branch. Somebody who declines leaves the thing with the giver by `AutoMovieMotionContact.hold`. Somebody who stops it does the same and raises a hand by `bring`.

The receiver arrives with the offer, because it names that arrival, and both hold the thing until `leaves`.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionExchange.ts#AutoMovieMotionExchange.handshake

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both hands meet by `AutoMovieMotionContact.hold`, and the fingers close by `AutoMovieMotionClosing.close`. An offered hand is `AutoMovieMotionReach.bring`, and the shake is `AutoMovieMotionPosture.layOver` with one sine.

An offer that is shaken has two calls of `bring`, before `closed` and after it, so that the shake is not pulled back to the offered place. Both name the same end, target, hold and approach.

`contact`, `closed`, `shaken` and `leaves` count authored durations, and an answer without a shake lets `shaken` fall on `closed`. A refusal states the offer and its return alone. Amplitude, period and direction of the shake are authored.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

