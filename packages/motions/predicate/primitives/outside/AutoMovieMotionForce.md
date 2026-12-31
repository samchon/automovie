# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.push

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a force at a frame, in stated axes, for a stated time. The author gives the force, an optional moment and an optional size of the area it acts on. The result is one public `influence` with a law of type `force` between `begin` and `end`. What the body does under it is left to the simulation.

The local `acts` wraps the law and names the clock through `lasts`, so a null duration leaves the interval open. The two optional fields are copied only when the author states them, because an absent field and an undefined one differ in the public type. Newtons, newton metres and the axes are not converted or checked.

`weatherCases.ts` calls this function. The acceleration under a constant and a keyed force in `AutoMovieMotionForce.test.ts` has not been measured on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.jolt

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares an impulse at one moment, such as a shove or a hit from outside the staging. The influence `acts` has a law of type `impulse` at `begin`, with the authored place, axes, impulse and optional moment. The change of speed follows from the masses in the simulation.

The act has no duration, so `end` equals `begin` through a public instant. This function does not use the shared `acts`, because an impulse takes a moment and the other laws take an interval. It never replaces an impulse by a force over a short time.

The staged reactions in `reactionCases.ts` start from it. The jump of velocity at `begin`, the turn from an impulse off the centre and the swing of a box that hangs from a line are asserted in `AutoMovieMotionForce.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.pull

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a tie between two frames, such as a rope, a lead or a spring. The author states the length, how it stretches, and optionally its damping, the things it runs over and the load at which it breaks. The public law `tie` holds from `begin` to `end`.

`acts` adds the clock and nothing else. The two ends stay frame references, so the compiler reads their distance at every moment. This function knows no slack, tension or break. The absence of `over`, `damping` or `breaks` reaches the law as absence, and no value takes its place.

`leadCases.ts` leads an animal with it. A slack line under gravity and the speed at the break are cases in `AutoMovieMotionForce.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.immerse

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a fluid in which bodies float, sink or are carried. The author passes the fields of the public fluid law under `fluid`. The function adds `type: "fluid"` and the clock from `acts`. Buoyancy and drag come from the simulation and the shapes.

The object is spread as it is given. A density, a surface or a flow with an impossible value therefore reaches the compiler, and no default is chosen here for a missing one. `lasts: null` keeps the fluid to the end of the staging.

`weatherCases.ts` calls it. The floating depth, the drift with a current and the release are cases in the two Force suites. A fluid needs time to act, so a duration of zero, literal or derived, is left to the compiler to refuse, and `AutoMovieMotionForce.test.ts` states that refusal. None of these cases has run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/outside/AutoMovieMotionForce.ts#AutoMovieMotionForce.draw

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a field that acts on whatever is in it, such as a pull toward a frame or another gravity. The author passes the fields of the public law under `field`. The function adds `type: "field"` and the clock, and it does not evaluate the field at any place.

The bodies on which it acts are chosen by the law of the author, so no list is built or filtered here. The end of the interval is a reference to `end`, or null. After it the simulation is free of the field without a further statement.

`besideVehicleCases.ts` calls it. The motion inside the field and the free motion after its end need separate results in `AutoMovieMotionForce.test.ts`, which has not run on this revision. Independent review is outstanding.

- satisfied: true
