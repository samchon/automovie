# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.pinkyPromise

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The little fingers hook by `AutoMovieMotionExchange.handshake`, and the thumbs are pressed together by `AutoMovieMotionContact.rest`.

The stamp starts when the shake is over, and the hook lasts until the stamp ends, because each names a moment of the other. The moments of the act are names of these two calls.

Which sites meet, the shake and the pressing time are authored. Bearings and balance are stated once by the act and handed to the handshake as empty.

In `src/templates/interaction/social/AutoMovieMotionSocial.declarations.test.ts`, "the stamp starts at the end of the shake and releases the hook on its own clock" fails if either call loses the moment it takes from the other or the stamp loses an authored option. In `AutoMovieMotionSocial.test.ts` beside it, "two ends stay hooked until the stamp upon them is over, offered place …" fails if the hook opens during the stamp.

- satisfied: true

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.rockPaperScissors

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pumping fists are `AutoMovieMotionReach.repeat`, the thrown signs one `AutoMovieMotionPosture.show`, and the places of the hands and their returns `AutoMovieMotionReach.bring`.

The signs start to open at `thrown`, the end of the last pump, and are there at `shown`. Both players share these moments, so the throw is simultaneous without comparing two clocks.

Who shows what is an input. The function knows no winner and draws no lot.

In `src/templates/interaction/social/AutoMovieMotionSocial.declarations.test.ts`, "changing the sign opening keeps the same pump, reveal and release dependencies" fails if signs and places leave the common moments. In `AutoMovieMotionSocial.test.ts` beside it, "after … beats all signs open at one moment, balanced …" fails if a sign opens before the last pump, and "rockPaperScissors covers returns, stance bearings, and two unequal signs" fails if a player gets the sign of the other.

- satisfied: true

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.secretHandshake

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each beat is one `AutoMovieMotionGrappling.hold` for the ends that meet, and one `AutoMovieMotionReach.bring` for every end that is drawn while they hold.

The authored beats run in order: each begins when the one before was left, holds for its stay, and has its own `contact0` and `leaves0`. The last returns count from the last of them.

Claps, bumps and slides are other inputs of the same calls. No beat is chosen or timed by where the hands are.

In `src/templates/interaction/social/AutoMovieMotionSocial.declarations.test.ts`, "the next clasp waits for release while a draw starts at contact" fails if a beat loses its own clock or starts before the one before was left. In `AutoMovieMotionSocial.test.ts` beside it, "a beat closes on its partner while another end takes a pose, and nothing jumps where it parts" fails if a closing member or the pose of a beat is lost.

- satisfied: true

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.chestBump

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both jumps are `AutoMovieMotionPassage.jump` with common moments `low`, `leave` and `land`. Each meeting in the air is an `AutoMovieMotionContact.rest`.

`contact` is the public moment at the authored share of the flight, between `leave` and `land`. Every jump gets the same share under one name, so a drawn share is one value for the contact and for the height of both bodies.

The authored places at that share decide whether the chests meet. No flight path is computed here, and no rebound follows from the contact.

In `src/templates/interaction/social/AutoMovieMotionSocial.declarations.test.ts`, "one drawn share of the flight sets the contact and the pose of both jumpers" fails if a jumper draws a share of its own. In `AutoMovieMotionSocial.test.ts` beside it, "only the selected jumper turns while both share the flight and meeting clock" fails if a jump or a meeting leaves the common moments, and "chestBump covers alternate share, turns, lasts: null, and multiple meetings" fails if a meeting of several is lost.

- satisfied: true

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.crowdNavigate

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Going through a crowd is `AutoMovieMotionPassage.steps`, with `AutoMovieMotionReach.apart` for every gap, `AutoMovieMotionPosture.show` for a turned shoulder and `AutoMovieMotionContact.rest` for a touch.

The footfalls are authored. A gap declares two groups and a margin, and the compiler finds how they keep it. The function plans no route and reads no place of the crowd.

A shown posture or a touch begins at its authored time after the begin, by an instant of its own. `end` is the last step.

In `src/templates/interaction/social/AutoMovieMotionSocial.declarations.test.ts`, "changing the arm departure leaves the crowd path and its narrowing pose intact" fails if one part times another. In `AutoMovieMotionSocial.test.ts` beside it, "crowdNavigate changes the surface gap and the arm that yields independently" fails if the margin or the yielding group is not passed on, and "an additional post changes no landing with a distant gap requested …" fails if a gap moves an authored footfall.

- satisfied: true

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.turnToSpeaker

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Eyes, head and trunk turn by one `AutoMovieMotionReach.look` each, and the feet by an optional `AutoMovieMotionPassage.turn`.

Every part starts at its authored time. `faced` is bounded to come after all arrivals, or is the only arrival itself. The looks last until `end`, the authored stay behind it.

The author decides whether the feet turn, by giving `pivot` or `null`. The angle to the speaker is not measured to choose it.

In `src/templates/interaction/social/AutoMovieMotionSocial.declarations.test.ts`, "the speaker is faced at the last arrival even when the first look has the longer delay" fails if `faced` ignores an arrival or a look ends before the act. In `AutoMovieMotionSocial.test.ts` beside it, "turnToSpeaker covers pivot turn on bearing feet" fails if the feet turn at another time or slide, and "a delayed look turns only the hub toward speaker side …" fails if an unselected joint takes part.

- satisfied: true

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.doubleTake

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each take is one `AutoMovieMotionReach.look` for every authored part, and an `AutoMovieMotionPosture.show` where a face goes with it.

The takes stand in the authored order, and each begins when the one before is left. The glance away between two looks is a take like the others, with its own target.

Arrival and stay are authored for each. The function repeats no look by itself, and `end` is the moment at which the last is left.

In `src/templates/interaction/social/AutoMovieMotionSocial.declarations.test.ts`, "the second look starts at release and retargeting it leaves the first look and both clocks intact" fails if a take starts early or its target times another take. In `AutoMovieMotionSocial.test.ts` beside it, "doubleTake covers several looks per take" fails if only one part looks, and "doubleTake reports the fixed eye facing away from the target" fails if a missed look is hidden.

- satisfied: true

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.peek

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leaning out is one `AutoMovieMotionReach.bring`, each look one `AutoMovieMotionReach.look`, a hand at the edge one `AutoMovieMotionContact.rest`, and each return a further `bring`.

All of them arrive at `out` and stay until `leaves`. Both count authored durations.

How far the head has to come out is the authored target. The function tests neither the line of sight nor the corner that hides the body.

In `src/templates/interaction/social/AutoMovieMotionSocial.declarations.test.ts`, "a peek shares the lean and release clock with the gaze and rest even without a return" fails if a part leaves `out` or `leaves`, and "peek waits for both returns from release and keeps their targets separate" fails if a return starts early or `end` ignores one.

- satisfied: true
