# src/templates/locomotion/floor/AutoMovieMotionSeat.ts#AutoMovieMotionSeat.sit

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares a body that sits down on a frame while both feet stay where they stand. The author gives the seat, two durations, how far the seat has come at `lowers` and how far the chest leans at both beats. The descent is one `AutoMovieMotionPassage.course`.

At `lowers` the seat is asked at a public `between` frame of where it was held at the begin and the support. Its weights are `lowerShare` and the declared complement, both from one named number. The leans are lengths of a leg that the compiler measures. The contact of the seat begins at `sits` and sets out from `lowers`.

With a cut the template adds one `AutoMovieMotionContact.bear` for the four feet, from the cut to the planned `sits`. It takes the frames and holds that the course already has. The cut ends everything in the way, so without this second primitive the feet would let go together with the seat. The cut has one name in both calls, and no time is moved.

The support is named once by `sharedFrame`. Fixed values are the hold of the seat, which may tilt by 50° and turn by 20°, and the spreads of `spreadsOf`. No height of a chair is read or guessed.

- satisfied: true

# src/templates/locomotion/floor/AutoMovieMotionSeat.ts#AutoMovieMotionSeat.rise

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`rise` builds one public `AutoMovieMotionPassage.course` with the authored `gathers`, `rises` and `stands` durations, `gatherLean`, `riseLean`, seat and foot contacts. At `gathers` the chest is stated in the provided support frame; at `rises` and `stands` the chest and hips use the `underFeet` frame built from held soles, with knees at 0 through `bendsOf` and `sharedNumber` naming authored inputs. The seat contact ends at `gathers` and feet stay via `footing`; no balance or support measure or chair height is inferred. The compiler reads the course through `readStaging` and Kinematics resolves it in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

