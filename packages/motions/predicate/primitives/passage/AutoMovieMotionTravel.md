# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.go

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`go` emits one public `path` (`goes`) from authored marks, frame, faces, tolerance, optional `rolls`, `turns`, `keys` and `beats`, naming mark instants through `after` and `sharedMoment` and `begin`/`end` through `lasts` and the last mark. Position shifts retain authored `x`, `y`, `z`, `along` and `velocity`; keyed attitudes map authored `yaw`, `pitch`, `roll` and `rate` through `leaning` and `stated`; `along` (and deprecated `leans` alias) maps to a public `along` attitude with `AHEAD` and `UP` and computes no gravity-derived bank. `rolls` delegates to `AutoMovieMotionContact.roll`, `keys` to public keys and `beats` to `AutoMovieMotionPosture.layOver` with declared `sum` delays. No local arithmetic, trajectory sampling or balance rule is computed. The compiler reads the path through `readStaging` and Kinematics evaluates points and attitudes in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.carry

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares that a frame follows an authored course while other acts move the parts of the body, as the trunk of a swimmer behind the strokes. The author gives the course with its pace and tolerance, and how long it takes.

`carried` (`src/internal/statement/carried.ts`) turns that into one public `path` named `carries`. It copies `course`, `pace` and `tolerance` and adds only the interval. All kinds of the public course are possible, because the function does not look at the kind. `Passage.steps` emits the way of its carrier through the same helper.

The interval runs from `begin` to `end`, which `lasts` ties to the authored duration or moment. With `null` it stays open and there is no `end`. The function adds no point, no speed and no default tolerance.

It was added because `AutoMovieMotionAquatic.swim` could only write this path itself.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.follow

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares members that follow a leader, each with its own delay and place beside it. For each member one public relation joins its frame to the leader's frame, shifted by `aside`. `lead: 1` states that the member gives way and the leader does not.

A delay is the public `delayed` frame with the authored seconds. A literal zero names the leader's frame itself. `sharedFrame` binds the leader once when several members refer to it, and a single member keeps the frame as given.

Treads pass to `Contact.roll` in the order of the author, over the same interval as the relation. Neither a path nor a speed of a member is stated.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.tow

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`tow` emits one public `joined` relation `drawn` from `begin` to `end` between the authored `by` and `at` frames with authored `hold` fields forwarded through `stated`, plus public `AutoMovieMotionContact.roll` groups for authored treads through `rolling`. `lasts` names the interval; no trailer path, load, mass or contact solution is computed here. The compiler reads the group through `readStaging` and Kinematics resolves relations and rolling contacts in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

