# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.text

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Typing is `AutoMovieMotionHandling.play` with the authored taps of each finger. Hands and device stay in place by `AutoMovieMotionReach.bring` until the last tap, and returns use `bring` too.

One instant `ready` belongs to the clock of the act: it comes after every place is reached and before the first tap of every finger. These are public bounds between named moments, and the compiler finds a second that meets them. Without places it is left out.

Which finger takes which key at which time is the authored list. The function assigns no finger and measures no way between two keys.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.turnPage

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand turns the page by one `AutoMovieMotionContact.drive` of its hinge, and goes back by `AutoMovieMotionReach.bring`.

The drive gets two authored values. The first is the angle at which the page lies, at the moment of the contact, because a pace needs a value at both ends. The second is the turned angle in the authored time.

`held`, `turned` and `end` are moments of these calls. The path of the finger follows from the hinge and the hold, and no arc is stated here.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.countMoney

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each piece is one `AutoMovieMotionHandling.putDown` with its authored grip, place and times. The template only puts them in a row.

A piece begins at the end of the one before it. `counted0` and so on name the moments at which the pieces are let go, and `end` is the end of the last.

One shared cut calls off the way of every piece, with its contacts. Only the authored bearings of the holders outlast it, since `putDown` states them beside its way. No place in the stack is worked out from the number of pieces.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.regrasp

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The authored type selects one of two primitives. A hand that slides along the thing uses `AutoMovieMotionContact.slide`. A hand that changes its grip uses `AutoMovieMotionContact.handOver` from the old hold to the new one, with `AutoMovieMotionPosture.show` for the fingers.

The way of the slide, or both grips with their overlap, are inputs. The fingers begin to close at the contact of the new grip and stay as long as it does.

Without an old grip the thing is held by another statement of the author. The function looks for no contact point on the thing.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

