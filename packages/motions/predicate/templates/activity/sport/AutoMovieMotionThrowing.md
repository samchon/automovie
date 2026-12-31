# src/templates/activity/sport/AutoMovieMotionThrowing.ts#AutoMovieMotionThrowing.throwObject

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The throw itself is `AutoMovieMotionStrike.launch`. Around it stand an optional `AutoMovieMotionPassage.course` for the steps, one `AutoMovieMotionContact.hold` for each guiding hand, an `AutoMovieMotionPosture.show` for the fingers that open, and an `AutoMovieMotionReach.bring` for each return.

A guiding hand holds from the begin to its own moment `lets0`, `lets1` and so on, counted from the turning point as the author states. The input asks for a moment before the release. The function neither checks nor moves it.

`turn`, `release`, `finish` and `arrival` are read from the launch by name. The speed or place of the thing is the input `leaves`, so no ballistic path is worked out here.

In `src/templates/activity/sport/AutoMovieMotionThrowing.test.ts`, "each guide holds the thing from the begin until its own time after the turning point" fails if a guide is moved or loses its own bound. "a thing that is let go flies on with the speed that the hand gave it" fails if the template pushes the thing at the release. "a drawn end calls off the throw, its guides and its return at one moment, and the steps go on" fails if a part draws its own end.

- satisfied: true

# src/templates/activity/sport/AutoMovieMotionThrowing.ts#AutoMovieMotionThrowing.catchObject

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`gripped` gives every holder an `AutoMovieMotionContact.hold` that arrives at `contact`, and an `AutoMovieMotionClosing.close` that has closed at `closed`. The body goes by an optional `AutoMovieMotionPassage.course`, and the thing is drawn in by `AutoMovieMotionReach.bring`.

The holder meets the thing because both frames of the join are declared to coincide at the authored moment. Where the thing flies at that moment is never read or predicted here.

A stated `lasts` adds the moment `leaves`, at which the holds and the last place end. With `null` both stay open. A catch without `gives` ends when the fingers have closed.

In `src/templates/activity/sport/AutoMovieMotionThrowing.test.ts`, "a flying thing is met where it flies and drawn with the catch, lasts %s" follows the ball by weight up to the contact. It fails if the flight is led toward the hand, or if the hold ends elsewhere than at `leaves`. "catchObject covers goes course, finite lasts, closing members, gives: null, and stated stance" fails if a catch without `gives` ends at another moment than `closed`.

- satisfied: true
