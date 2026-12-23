# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.clasp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The hand closes on the partner's palm. Both people declare their half, and the digits are fitted to the other hand by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Unless told otherwise the partner uses the hand of the same name, as in a handshake. Nothing else is chosen here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two pairs of unlike people bring their right palms together, once with the clasp and once without. With it the fingertips must lie nearer to the partner's hand than without it. The left hand, a partner's hand of the other side and the ways the fingers can meet are not played.

- satisfied: false

# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.cue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A named signal goes to an entity at an instant. The entity's own movement decides what to do with it.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No gesture is implied.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two tests listen on the cued track: the signal has to arrive once, at 0.6 s, under its name.

- satisfied: true

# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.dwell

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It returns one field of a shared contact, so it says nothing the field does not. It is kept because a production may call it, and that keeps this section open.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It reads one field.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The same meeting is played with 0.15 s and with 0.6 s. The time from the contact to the parting has to be the one given, and the palms have to stay together for as long.

- satisfied: true

# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.kinds

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A table of contact descriptions is copied. That is no outcome of a motion. It is kept because a production may call it, and that keeps this section open.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

There is nothing in it besides the copy.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The copy has to equal the table and not be the same object, which is all it promises.

- satisfied: true

# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.link

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A hold on a partner stays while both move, with one who leads and one who follows. The follower's steps and give are computed from the leader.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Lead and follow, delay and compliance pass as the author wrote them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two pairs of unlike people keep a hand on the partner's waist in a played test. An empty hold, oneself as partner and a yielding leader are refused. That the follower steps after the leader, behind by the delay, and gives by the compliance is read by no case.

- satisfied: false

# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.mesh

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An embrace or a lift is stated by its roles, its contacts and a key pose. The key pose is the part that is too much: it holds joint offsets of the bodies it was made with, where the outcome is only which surfaces touch. The compiler takes no contact between two bodies that both may satisfy anywhere in a region, and the tag at the function names it.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The operation holds the author's record and changes nothing in it.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The declaration is admitted in one test with `clasp`. An embrace of two unlike bodies is not played.

- satisfied: false

# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.share

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each role gets a frame of the same meeting, with a common width and dwell. The author gives the height and the facing, and the compiler finds the place from both people.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It names a frame per role and adds none of its own.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two pairs of unlike people bring their right palms to the frames of one meeting on an agreed clock. No place is given, so it has to come from both bodies: the palms arrive at the same instant and lie on one another until they part. A place the author fixes, the amplitude and a meeting out of reach have no case.

- satisfied: false

# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.wait

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A phase ends with another's event and a delay, or with the performer's own reaction time. Both are resolved on the film's clock.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

When the delay is absent it is replaced by a request for a latency, not by a number.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The phase of two unlike people has to end the authored delay after the partner's event. Without a delay the request for a latency is compared as declared, and how long it lasts when it is played is not read.

- satisfied: false
