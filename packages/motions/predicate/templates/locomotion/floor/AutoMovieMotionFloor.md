# src/templates/locomotion/floor/AutoMovieMotionFloor.ts#AutoMovieMotionFloor.down

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares the way from standing to one of five positions on the ground: seated, on the back, on the front, on the hands or on all fours. The author gives the ground, the side that goes first, the form and the first wait. The result is one `AutoMovieMotionPassage.course`.

`floorWays` holds each way as a list of positions and contacts. Longer ways reuse the list of a shorter one, so lying on the back continues sitting down. A position names hips, leans, joint angles and feet, and `beatsOf` turns it into a beat with the declared goals. A contact names the beats between which it lasts. Places are shares of a leg or `kept` directions on the ground, and `footRaised` takes half of a step as a declared factor.

`form` holds six lengths and angles that an author passes, and `formed` names each one once for joints and supports. `FORM` is data for a caller. The angles of the positions and their times, such as 100° of the knees at `folds` after 0.8 s, are fixed data of these ways. Times can be replaced by name through `seconds`, and angles beyond `form` cannot. They are declared numbers and depend on no measured body.

With `seconds` the template adds instants that refer to its beats and one that refers to each given name. They place nothing. A name that the chosen way does not have thus reaches the compiler as an unresolved reference and is not dropped.

`floorCases.ts` lies down with it. Earlier CI failed or did not finish several ways, among them the front and all fours with chest accelerations 14,936.296 and 15,025.897 deg/s² over the limit and palms up to 0.13071 m above the ground at `folds`. The arms of each position are now declared, and no run has covered that. `floorSupports.test.ts` draws the form on the ways onto the seat, the front and all fours and expects one name for each quantity. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/templates/locomotion/floor/AutoMovieMotionFloor.ts#AutoMovieMotionFloor.up

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares the way back to standing from the same five positions. Each way up is a list of its own in `floorWays`, stated from the moment at which it begins. No way down is run backwards by the builder. The result is again one `AutoMovieMotionPassage.course`.

Two moments are kept apart. The supports on which the body lies are held from the begin of the act, and the places of the returning feet from the authored `stood`, at which the body last stood. Both are references, and the ground has one name in all contacts. The first beat is the position itself, reached after the authored `still`.

The contacts of the lying body end and those of the feet begin at named beats of the list. Balance starts where the feet bear alone, at `stands` or `folds`. The builder chooses the list by `off` and the order of the feet by `side`, and it compares no height and no distance.

`seconds`, `form` and the added instants work as in `down`. A name that only a way down has is therefore reported here. A form that shall be equal in both acts needs a name from the author, because each act names its own draw.

`reactionCases.ts` gets up with it after a fall. Earlier CI lost support from 3.117063 to 3.205421 s on the way up from all fours and found a toe 0.108056 m below the ground at the handover from the descent. That finding is open. `AutoMovieMotionFloor.bodies.test.ts` gives the ways onto the seat and off it a name in `seconds` that they do not time and expects the compiler to report it. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true
