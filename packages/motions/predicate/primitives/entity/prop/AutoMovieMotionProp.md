# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.articulate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Named links get tracks one after the other. The compiler carries the children of each link and keeps the last value once a track is over.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The tracks are only labelled. Their angles and seconds are the author's.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite reads a shoulder halfway along and after its track. A wall broken by a moving projectile uses the same call as its source.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.bake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The surface is fixed, the ball has a velocity and the targets lie loose on a floor. Every collision after the release is solved by the rigid body solver.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

All bodies start at the release second and take the author's profiles and poses. No contact is foreseen here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The ball reaches the pin at the instant that sliding friction and then rolling give, the pin stands until then and is driven on, and the surface keeps its place. One ball, one pin and one speed are played.

- satisfied: false

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.drag

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A leader's site and a load on the ground are named. The way the load trails, turns and lags is integrated by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is a type name in front of the author's props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test compiles a load behind a moving leader and asks that both bodies exist. It does not check that the load follows the path, so that promise is unproven.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutter

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A thin plate with its size, density and first spin falls to a floor. Lift, drag and tumbling in still air are the solver's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The plate's shape is assembled from the author's numbers, without an estimated falling time.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A plate is dropped and has to be lower after three seconds than after a quarter. That it flutters and does not fall like a stone is not asserted.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutterInWind

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

This is the falling plate with the shot's wind added to the scene. How far the wind takes it is again simulated.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The wind passes through as given. There is no drift estimate.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two drops of the same plate are compared, and the one in the wind must land downwind of the other.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fracture

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A cue, a source and the cutting planes are declared, and the pieces are held where they are. The compiler cuts the convex solid.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author's cuts are grouped into one break with `held` set.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A box is cut at its cue and two pieces must come out. That they stay in place has no assertion of its own.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The broken pieces are let go over a level floor. Their fall, contact and friction are the solver's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A height becomes a horizontal plane with the author's friction. No resting place is given.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two pieces are dropped in a test and may not be below the floor half a second later.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSeparate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each piece receives a horizontal velocity by the author, and the floor waits below. The paths after that are simulated.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The velocities are paired with the pieces by the compiler, not here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The first piece is sent one way and the second the other, and they must have parted in that order after 0.4 s.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSettle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It is the falling break without a stated friction, for pieces that shall come to rest where they land. When and where they rest is the solver's answer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The props go to `fractureFall` unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A test plays it and counts two pieces. It does not read whether they are at rest, which the name promises.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.goals

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A watch over a goal's opening is added to a flight that already exists. The compiler decides whether the ball went through and when.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author's flight and its earlier watches are kept, and one more is appended.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The prop suite plays a throw at a goal and only asks that it compiles. A scored and a missed goal are not told apart by a test.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.hang

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A side, a height on the belt line and a tilt name where a carrier hangs. The compiler finds that place on the wearer's own pelvis.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No body width is assumed, which is why the same words fit two people.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two hangs at different heights are compiled and their seats must lie at the authored heights. A narrow and a broad wearer are not compared.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.line

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The points a cord runs through are named, on whatever moves. Its straight parts at each second are drawn by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Only the kind of movement is added.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A cord between two fixed points ends at the last one, lets half a metre hang from it when it is that much longer, and is refused when it is too short. No case ties it to a moving hand or bit, which is what it is for.

- satisfied: false

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.pocketed

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A deck gains a watch that names balls and pockets. Whether a ball has dropped is judged on the simulated paths.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each pocket only gets its type.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite asks that the deck's bodies are unchanged by the watch and that it compiles. A ball that really drops is not among the tests.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.roll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A round body with its gyration is released on a plane. Slipping, the change to pure rolling and the stop are integrated from friction.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Radius, axis and gyration are gathered into a shape, and no stopping distance is worked out.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A ball is rolled for a second: it must have gone forward and stay on its plane. The events `rolling` and `rest` are not asserted.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.sheathe

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Carrier, blade and their fitting lengths are named. The line on which the blade is drawn is taken from both models' sites by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Three props are put together into a seat.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A sword in a scabbard is compiled, and the staged result must name the two and mount one on the other.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A body that keeps its attitude is released along a plane. The way it slows down is friction's work in the solver.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The shape `upright` is the declaration's whole meaning, namely that it does not topple.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite slides a prop for a second and asks for progress and for an unchanged rotation.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.spinDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A disc is set on its rim at a point with its spin and its lean. The ever faster wobble until it lies flat is the solver's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It starts from an unrotated pose, and the lean is one of the author's numbers.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A leaning disc is compiled in a test which only counts one body. The `flat` instant is not asked for, so the end is unproven.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.toppled

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The pins to be counted are named on top of an existing deck. Which of them are down is judged by the compiler from their final attitude.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It appends one watch and copies the rest.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The struck pin is reported down, a pin beside the ball's way is not, and nothing is reported unwatched. The source says `the pins a delivery leaves down` and one pin at a time is played, not a rack.

- satisfied: false

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetation

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One free branch with its stiffness stands in a named wind. The bending over time is the compiler's oscillator.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Base, direction and branch are regrouped for the sway travel.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The branch must lean, and to the downwind side, in the test that plays it.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationPose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A single branch on its own hinge is the one-row form of the sibling list below, and the compiler bends it alike.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It only wraps the branch in a list.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The stock flower stands in a wind in the suite: its stem must lean downwind and its base may not move.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationSiblingPose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Several hinges of one rooted plant share a wind, and twigs may name the branch they grow on. Their angles at each second are computed later.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each branch keeps its own numbers. None is averaged or scaled here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two branches of one plant are played, and both have to bend. A twig on a branch is not in that test.

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.wear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The covered segment and the fit are given. Which bone carries the piece and where it sits on this person are resolved by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The seat takes over the author's props as they stand.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A head piece and a shin piece must get different seats, the head's at the expected distance. A gauntlet whose fingers close has no test.
