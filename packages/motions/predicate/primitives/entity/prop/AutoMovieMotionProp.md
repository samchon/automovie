# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.articulate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Named links get tracks one after the other. The compiler carries the children of each link and keeps the last value once a track is over.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The tracks are only labelled. Their angles and seconds are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A hinge and a slide are at their authored places during and after each track, a second track goes on from the first, and one past the stop is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.bake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The surface is fixed, the ball has a velocity and the targets lie loose on a floor. Every collision after the release is solved by the rigid body solver. A floor that slopes can be stated and is refused by the solver today; the `@todo` at `floorPlane.Floor` waits for bodies that land, slide and rest on one.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

All bodies start at the release second and take the author's profiles and poses. No contact is foreseen here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

At two speeds the ball reaches the pin at the instant that sliding friction and then rolling give, the pin stands until then and is driven on, and the surface keeps its place. A deck that ends before its release is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.drag

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A leader's site and a load on the ground are named. The way the load trails, turns and lags is integrated by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is a type name in front of the author's props.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The load stays on the ground behind its moving leader, a trace's length from it at every second, and comes along. One load on one straight way is played.

- satisfied: false

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutter

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A thin plate with its size, density and first spin falls to a floor. Lift, drag and tumbling in still air are the solver's. A floor that slopes can be stated and is refused by the solver today; the `@todo` at `floorPlane.Floor` waits for bodies that land, slide and rest on one.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The plate's shape is assembled from the author's numbers, without an estimated falling time.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Three plates fall slower than a stone, the denser faster, and land at the height of their ground, and a plate of no size is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutterInWind

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

This is the falling plate with the shot's wind added to the scene. How far the wind takes it is again simulated. A floor that slopes can be stated and is refused by the solver today; the `@todo` at `floorPlane.Floor` waits for bodies that land, slide and rest on one.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The wind passes through as given. There is no drift estimate.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two plates land downwind of where they fall in still air, whichever way the wind blows.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fracture

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A cue, a source and the cutting planes are declared, and the pieces are held where they are. The compiler cuts the convex solid.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author's cuts are grouped into one break with `held` set.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A solid is cut at its cue into as many pieces as it has sites, which keep its place and attitude, and one site alone is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The broken pieces are let go over a floor. Their fall, contact and friction are the solver's. A floor that slopes can be stated and is refused by the solver today; the `@todo` at `floorPlane.Floor` waits for bodies that land, slide and rest on one.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A height becomes a horizontal plane with the author's friction. No resting place is given.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two and three pieces fall freely from rest and lie on floors of two heights, and an end before the cue is refused. The case on a floor that slopes is red until the solver takes it.

- satisfied: false

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSeparate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each piece receives a horizontal velocity by the author, and the floor waits below. The paths after that are simulated. A floor that slopes can be stated and is refused by the solver today; the `@todo` at `floorPlane.Floor` waits for bodies that land, slide and rest on one.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The velocities are paired with the pieces by the compiler, not here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two and three pieces are where their own velocities take them, slide on where the floor has friction, and velocities for fewer pieces than there are get refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSettle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It is the falling break without a stated friction, for pieces that shall come to rest where they land. When and where they rest is the solver's answer. A floor that slopes can be stated and is refused by the solver today; the `@todo` at `floorPlane.Floor` waits for bodies that land, slide and rest on one.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The props go to `fractureFall` unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Every piece rests from the second its fall takes, on floors of two heights, and an end before the cue is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.goals

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A watch over a goal's opening is added to a flight that already exists. The compiler decides whether the ball went through and when.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author's flight and its earlier watches are kept, and one more is appended.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A throw at the mouth is credited to the ball and the goal, one two metres wide of the post is not, and a goal that does not stand there is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.hang

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A side, a height on the belt line and a tilt name where a carrier hangs. The compiler finds that place on the wearer's own pelvis.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No body width is assumed, which is why the same words fit two people.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The carrier hangs at the authored heights, further out on a large person than on a small one by the same words, and an unknown wearer is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.line

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The points a cord runs through are named, on whatever moves. Its straight parts at each second are drawn by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Only the kind of movement is added.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A cord between fixed points ends at the last one, lets half a metre hang from it when it is that much longer, follows the person it is tied to, and is refused when it is too short.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.pocketed

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A deck gains a watch that names balls and pockets. Whether a ball has dropped is judged on the simulated paths.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each pocket only gets its type.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A ball that drops at a pocket is credited to that pocket and no other, one still on the bed to none, and a ball that is not on the deck is refused. The deck's bodies are unchanged.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.roll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A round body with its gyration is released on a plane. Slipping, the change to pure rolling and the stop are integrated from friction.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Radius, axis and gyration are gathered into a shape, and no stopping distance is worked out.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Three balls stay on their plane, turn by the way they go over their own radius, publish `rolling` and `rest`, go four times as far at twice the speed, and an end before the start is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.sheathe

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Carrier, blade and their fitting lengths are named. The line on which the blade is drawn is taken from both models' sites by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Three props are put together into a seat.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A sword in a scabbard is seated on its line, the two are named and mounted, and a blade that is not there is refused. One pair is played.

- satisfied: false

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A body that keeps its attitude is released along a plane. The way it slows down is friction's work in the solver.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The shape `upright` is the declaration's whole meaning, namely that it does not topple.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Three bodies keep their attitude and stop after the way their speed and friction give, and stay. A negative friction and an end before the start are refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.spinDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A disc is set on its rim at a point with its spin and its lean. The ever faster wobble until it lies flat is the solver's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It starts from an unrotated pose, and the lean is one of the author's numbers.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Discs of two sizes lean less and less until they lie flat at `flat`, later from a steeper lean, and a disc of no size is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.toppled

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The pins to be counted are named on top of an existing deck. Which of them are down is judged by the compiler from their final attitude.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It appends one watch and copies the rest.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Of two pins the struck one is reported down and the one beside the way is not, nothing is reported unwatched, and a pin that is not there is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetation

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One free branch with its stiffness stands in a named wind. The bending over time is the compiler's oscillator.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Base, direction and branch are regrouped for the sway travel.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The branch leans downwind, less when it is stiffer and more in a stronger wind, and a branch of no length is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationPose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A single branch on its own hinge is the one-row form of the sibling list below, and the compiler bends it alike.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It only wraps the branch in a list.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The stock flower's stem and a bare limb lean downwind on their hinges with the base in its place, and a negative stiffness is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationSiblingPose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Several hinges of one rooted plant share a wind, and twigs may name the branch they grow on. Their angles at each second are computed later.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each branch keeps its own numbers. None is averaged or scaled here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two branches on one plant and a twig on its limb bend downwind, the twig stays on its limb, and an end before the start is refused.

- satisfied: true

# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.wear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The covered segment and the fit are given. Which bone carries the piece and where it sits on this person are resolved by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The seat takes over the author's props as they stand.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Head and shin pieces get different seats, the shin's at the middle of the shin of a small, an average and a large person, and an unknown wearer is refused. A gauntlet whose fingers close has no case.

- satisfied: false
