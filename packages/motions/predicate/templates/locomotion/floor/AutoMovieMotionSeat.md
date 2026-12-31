# src/templates/locomotion/floor/AutoMovieMotionSeat.ts#AutoMovieMotionSeat.sit

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares a body that sits down on a frame while both feet stay where they stand. The author gives the seat, two durations, how far the seat has come at `lowers` and how far the chest leans at both beats. The descent is one `AutoMovieMotionPassage.course`.

At `lowers` the seat is asked at a public `between` frame of where it was held at the begin and the support. Its weights are `lowerShare` and the declared complement, both from one named number. The leans are lengths of a leg that the compiler measures. The contact of the seat begins at `sits` and sets out from `lowers`.

With a cut the template adds one `AutoMovieMotionContact.bear` for the four feet, from the cut to the planned `sits`. It takes the frames and holds that the course already has. The cut ends everything in the way, so without this second primitive the feet would let go together with the seat. The cut has one name in both calls, and no time is moved.

The support is named once by `sharedFrame`. Fixed values are the hold of the seat, which may tilt by 50° and turn by 20°, and the spreads of `spreadsOf`. No height of a chair is read or guessed.

`everydayCases.ts` sits with it. Earlier CI failed the seats at 0.42 and 0.5 m and the cuts at 0.2 and 0.6 s with acceleration findings that Kinematics has not resolved. `floorSupports.test.ts` reads a drawn share and its complement under one name, and on a support that moves it expects the stand held at the begin and the support not held. The Seat and Floor suites have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/templates/locomotion/floor/AutoMovieMotionSeat.ts#AutoMovieMotionSeat.rise

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares a body that gathers itself on a seat and stands up. It is one `AutoMovieMotionPassage.course` with the beats `gathers`, `rises` and `stands`, each after an authored duration.

The seat bears until `gathers`, and the balance over the feet starts at the same beat. Until then the chest leans in the frame of the support, afterwards in the frame between both soles as they were held at the begin. That frame is a public `between` with two equal weights. `gatherLean` and `riseLean` are separate inputs, each a share of a leg.

Standing is asked by the hips over that frame, the chest above it and both knees at 0 through `bendsOf`. The feet keep their four contacts through the whole course, so a cut needs no second statement here.

The moment at which the seat lets go is authored, and the template does not look for the one at which the weight would allow it. If the stated lean is too small, the compiler reports the missing balance.

`everydayCases.ts` rises with it. The earlier acceleration finding at 0.42 m came from sitting and rising in one act and was not traced to either. `floorSupports.test.ts` draws both leans about the same mean and expects each beat to keep its own draw. The Seat and Floor suites have not run on this revision, and independent review is outstanding.

- satisfied: true
