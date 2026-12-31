# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.go

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares the way of a thing that moves as a whole, with its wheels, controls and rhythms. The author gives marks with seconds, shifts, angles and optional speeds, or one mark at which the thing stays. The compiler interpolates the way, derives the turn of each tread and balances a leaning ride.

The marks become the points of one public `path`. Each point is the origin of the frame as it was at `begin`, with the shift of its mark. A literal second is an offset of `begin`, and a deferred one is a named instant. A mark may also give the moment at which the thing is there, and then the named instant refers to that moment with 0 s between them. With `faces: "keyed"` the angles become `rotation` keys through `leaning`, which lists turns about axes and flips the sign of a pitch in a declared `sum`. If all marks carry the same literal angles, one key states them. With `"along"` or `"leans"` the public attitude `along` asks the compiler for the heading.

`rolls` becomes one `Contact.roll` for each tread, `turns` a path of type `rate`, `keys` a `keys` statement and `beats` a `Posture.layOver` whose delays are declared multiples of `trails`. With `marks: null` no path is declared, because the type then leaves the way to another statement, so `frame`, `faces` and `tolerance` have nothing to describe.

The staged ways in `thingMoves.ts`, `airCases.ts` and `transitionActs.ts` use it, and `AutoMovieMotionAnimal.does` states the way of a trunk by marks at its beats. Marks at moments and at drawn seconds, and equal draws for the start and the stop of a beat, are cases in `AutoMovieMotionTravel.test.ts`. The Travel suites have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.carry

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares that a frame follows an authored course while other acts move the parts of the body, as the trunk of a swimmer behind the strokes. The author gives the course with its pace and tolerance, and how long it takes.

`carried` (`src/internal/statement/carried.ts`) turns that into one public `path` named `carries`. It copies `course`, `pace` and `tolerance` and adds only the interval. All kinds of the public course are possible, because the function does not look at the kind. `Passage.steps` emits the way of its carrier through the same helper.

The interval runs from `begin` to `end`, which `lasts` ties to the authored duration or moment. With `null` it stays open and there is no `end`. The function adds no point, no speed and no default tolerance.

It was added because `AutoMovieMotionAquatic.swim` could only write this path itself. `AutoMovieMotionTravel.test.ts` states a course of points and one with a rate, each with a duration and without an end. The Travel suites have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.follow

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares members that follow a leader, each with its own delay and place beside it. For each member one public relation joins its frame to the leader's frame, shifted by `aside`. `lead: 1` states that the member gives way and the leader does not.

A delay is the public `delayed` frame with the authored seconds. The compiler reads the leader's earlier place from it, and this function samples nothing. A literal zero names the leader's frame itself. `sharedFrame` binds the leader once when several members refer to it, and a single member keeps the frame as given.

Treads pass to `Contact.roll` in the order of the author, over the same interval as the relation. Neither a path nor a speed of a member is stated.

`airCases.ts` states a formation with it. A recorded miss is open in Kinematics: earlier CI reported 10.707 mm in the rolling relation of a follower near 1.238 s. The revised case in `AutoMovieMotionTravel.test.ts` has not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/passage/AutoMovieMotionTravel.ts#AutoMovieMotionTravel.tow

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a thing drawn at its coupling by another one. The relation `drawn` joins the frame that pulls to the coupling from `begin` to `end`, with the directions that the author holds. Unlike `follow` it states no `lead`, so both sides may give way and the load acts on both.

`hold` passes through `stated`, which leaves out an absent field, and the public meaning of an absent hold applies. The treads of the drawn thing become `Contact.roll` groups on the stated ground. The way of the trailer behind a turn is not declared anywhere, because it follows from the coupling and the rolling.

`vehicleCases.ts` couples its trailers with it. The coupling, the treads and the release are cases in `AutoMovieMotionTravel.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true
