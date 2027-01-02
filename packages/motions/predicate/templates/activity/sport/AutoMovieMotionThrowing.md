# src/templates/activity/sport/AutoMovieMotionThrowing.ts#AutoMovieMotionThrowing.throwObject

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The throw itself is `AutoMovieMotionStrike.launch`. Around it stand an optional `AutoMovieMotionPassage.course` for the steps, one `AutoMovieMotionContact.hold` for each guiding hand, an `AutoMovieMotionPosture.show` for the fingers that open, and an `AutoMovieMotionReach.bring` for each return.

A guiding hand holds from the begin to its own moment `lets0`, `lets1` and so on, counted from the turning point as the author states. The input asks for a moment before the release. The function neither checks nor moves it.

`turn`, `release`, `finish` and `arrival` are read from the launch by name. The speed or place of the thing is the input `leaves`, so no ballistic path is worked out here.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/activity/sport/AutoMovieMotionThrowing.ts#AutoMovieMotionThrowing.catchObject

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`gripped` gives every holder an `AutoMovieMotionContact.hold` that arrives at `contact`, and an `AutoMovieMotionClosing.close` that has closed at `closed`. The body goes by an optional `AutoMovieMotionPassage.course`, and the thing is drawn in by `AutoMovieMotionReach.bring`.

The holder meets the thing because both frames of the join are declared to coincide at the authored moment. Where the thing flies at that moment is never read or predicted here.

A stated `lasts` adds the moment `leaves`, at which the holds and the last place end. With `null` both stay open. A catch without `gives` ends when the fingers have closed.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

