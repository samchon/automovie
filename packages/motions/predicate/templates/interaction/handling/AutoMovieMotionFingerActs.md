# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.text

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Typing is `AutoMovieMotionHandling.play` with the authored taps of each finger. Hands and device stay in place by `AutoMovieMotionReach.bring` until the last tap, and returns use `bring` too.

One instant `ready` belongs to the clock of the act: it comes after every place is reached and before the first tap of every finger. These are public bounds between named moments, and the compiler finds a second that meets them. Without places it is left out.

Which finger takes which key at which time is the authored list. The function assigns no finger and measures no way between two keys.

In `src/templates/interaction/handling/AutoMovieMotionFingerActs.test.ts`, "a held pad is brought near and tapped where it then is, bearing %s" fails if the pad leaves its place before the last tap or a return does not count from `typed`. "two ends tap their own places with the force %s, and the act ends with the last tap when none of them goes back" fails if a tap goes to another end or a force is made up.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.turnPage

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand turns the page by one `AutoMovieMotionContact.drive` of its hinge, and goes back by `AutoMovieMotionReach.bring`.

The drive gets two authored values. The first is the angle at which the page lies, at the moment of the contact, because a pace needs a value at both ends. The second is the turned angle in the authored time.

`held`, `turned` and `end` are moments of these calls. The path of the finger follows from the hinge and the hold, and no arc is stated here.

In `src/templates/interaction/handling/AutoMovieMotionFingerActs.test.ts`, "a leaf is turned by its edge and stays turned, bearing %s" fails if the hand does not stay at the edge through the turn. "a leaf is turned at the pace $pace, and the act ends with it when the end does not go back" compares the hinge with the stated pace, so it fails if the template states values between the two authored ones.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.countMoney

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each piece is one `AutoMovieMotionHandling.putDown` with its authored grip, place and times. The template only puts them in a row.

A piece begins at the end of the one before it. `counted0` and so on name the moments at which the pieces are let go, and `end` is the end of the last.

One shared cut calls off the way of every piece, with its contacts. Only the authored bearings of the holders outlast it, since `putDown` states them beside its way. No place in the stack is worked out from the number of pieces.

In `src/templates/interaction/handling/AutoMovieMotionFingerActs.test.ts`, "a card lands on its mark, and pieces land one after another, bearing %s" fails if a piece is laid elsewhere than on its own mark. "a drawn end calls off every piece at one moment, and each piece begins at the end of the one before" fails if a piece draws its own end or counts its begin from the list.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.regrasp

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The authored type selects one of two primitives. A hand that slides along the thing uses `AutoMovieMotionContact.slide`. A hand that changes its grip uses `AutoMovieMotionContact.handOver` from the old hold to the new one, with `AutoMovieMotionPosture.show` for the fingers.

The way of the slide, or both grips with their overlap, are inputs. The fingers begin to close at the contact of the new grip and stay as long as it does.

Without an old grip the thing is held by another statement of the author. The function looks for no contact point on the thing.

In `src/templates/interaction/handling/AutoMovieMotionFingerActs.test.ts`, "a held thing slides in its holder, and another holder takes it over, bearing %s" fails if either type goes through the primitive of the other or moves the thing at the change. "another holder takes a thing over from %s for a stated time while a member closes" fails if an absent old grip is filled in.

- satisfied: true
