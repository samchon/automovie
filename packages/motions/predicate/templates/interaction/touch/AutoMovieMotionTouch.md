# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.touch

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionTouch.ts` declares `contact` and `leaves` once. `touching` selects `Contact.rest` with optional `Posture.layOver`, `Contact.slide` with the facing frame, a `Reach.bring` miss, or a `Reach.repeat` tap. Taps use their own repeat clock from `begin`. Their shapes and returns use the repeat end, while the other ends use `leaves`. `comesLast` bounds the finish by `leaves`, every return arrival and the ends of taps without returns. The stance bears through that finish outside the cut.

`AutoMovieMotionTouch.test.ts` observes strokes, taps, a miss, a slide, a shape, returns, `rests` without strokes, a tap with return and a place out of reach. `AutoMovieMotionTouch.manner.test.ts` checks contact and return through `checkVaried` (both seeds, fresh replay, two table rows).

The three ends reach `contact`, `leaves` and `end` in order. `assertActJoins` compares reported rates with motion on each side. The stroke reverses over two and a half periods. The tap intervals run from 0.24 to 0.36 s in each 0.6 s pass. Both Touch files previously passed all 13 cases.

The existing stroke and tap results predate the revised `Contact.slide` and `Reach.repeat` frame bindings. Motions needs the moving surface and tip compared throughout the slide, then the pass contacts and release of a tapping end compared separately from the other ends at cancellation.

The same traversal emits each end’s action, shape, return and matching finish bound. For a slide it reads the moving site once before applying `facing`. Compare the site’s final path relative to the surface using the touching feature’s rest span for the 0.5% position and size limits and 0.5° for full orientation. Judge a deliberate miss against its offset target. The tap count and order of releases remain exact.

- satisfied: false

# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.highFive

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionTouch.ts` sends each pair to `Contact.rest` and each offer through `brought` to `Reach.bring`, all from `begin` to the same `contact`. Offers target the instant only. The joins keep their authored relative speeds and continue until `leaves`, which `follows` places an exact numeric dwell after contact. `returned` starts the returns there. The stance bearings outlast a cut of the joined pairs, offers and return goals.

`AutoMovieMotionTouch.test.ts` observes one and several pairs, filled and empty `offers` and `returns` and partners out of reach. `AutoMovieMotionTouch.manner.test.ts` checks meeting and return through `checkVaried`.

The tips meet and part from rest in the offered case. The clap case measures their relative normal speed from the played positions. It goes from -0.4 m/s to zero at contact and from zero to 0.6 m/s at release. Both Touch files previously passed all 13 cases.

The offers use point goals and the touching pairs use intervals. Motions must check the relative normal speed and both partners’ rates across a moving interruption while the stated stance remains. The earlier clap result predates the current contact and stance assembly.

Use each partner’s palm span or the touched rim diameter as the fixed reference. Compare each site in the opposing frame with position and dimension error at most 0.5% of that reference and a full rotation error at most 0.5°. Check the offered point, the ensuing contact interval and both authored speeds separately.

- satisfied: false

# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.blownKiss

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionTouch.ts` aliases `contact` and `leaves` to `Contact.rest` and its end. `Reach.bring` sends the hand from that end with the authored stay. Optional `Posture.show` opens the fingers from the same instant. `sent` names the send arrival and `end` follows the end of its stay or the arrival of a return begun there. The pose participates in the touch and `borne` keeps the support declarations outside the cut.

`AutoMovieMotionTouch.test.ts` observes `opens` and `returns` set and null. `AutoMovieMotionTouch.manner.test.ts` checks touch, send and return through `checkVaried`.

The arm stops at the touch, the departure, the end of the send, the start of the return and the home position. `assertActJoins` checks the event order and both one-sided rates at contact, release, send and return. Both Touch files previously passed all 13 cases.

The cited run predates the finite `Reach.bring` goal change. Motions needs a send with a deferred zero stay and one with a positive stay, both with the opening starting at touch release. A cut in the send must retain the planned return clock and release only the interrupted contacts.

Measure the palm relative to the lips at touch, then relative to the send target and return frame. Allow 0.5% of the undeformed hand span for position and size error and 0.5° for the shortest rotation including twist. Check the opening onset and the boundary between send and return separately.

- satisfied: false
