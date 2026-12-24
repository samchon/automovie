# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.arc

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The launch, the point that flies and the landing are named. Height, time in the air and the apex are ballistic results of the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Gravity may be stated and is not used here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Jumps to two heights are played by two bodies: the root rises by the stated apex, no foot touches there, and the body ends standing. An apex under the floor is refused.

- satisfied: true

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.bounce

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A bed, a window and the kind of bouncing are stated. The growing flights and the last landing are computed. The `@todo` there waits for a law that carries this flight between its two supports; until then the compiler refuses it. The `@todo` there waits for a law that carries this flight between its two supports; until then the compiler refuses it.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The number of bounces is not turned into seconds.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

On two bodies each count has to give one flight, higher than the last until the stated top, and no count at all has to be refused. It stays red until the engine carries the bout.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.fall

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Exit velocity, drag and what stops the fall are given. The second of the landing is a result. A fall with a line waits: the `@todo` there names the law that carries a body on a taut line. A fall with a line waits: the `@todo` there names the law that carries a body on a taut line.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The height is not divided by anything here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Falls of two bodies last what gravity, a first speed and drag make of the height, follow the parabola, and are refused for a negative drag or from the floor. The case of a line that stops the body stays red until the engine carries it.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.impact

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A launch by velocity alone ends in a landing on both feet. The `@todo` there waits for a law that carries this flight between its two supports; until then the compiler refuses it. The `@todo` there waits for a law that carries this flight between its two supports; until then the compiler refuses it.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The landing's instant stays open.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies thrown up at a stated speed have to reach the height and the second that gravity gives and end standing. It stays red until the engine carries the flight.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.land

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

What bears, on what, and how deep the knees go are stated. The absorbing movement is solved from the arriving speed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No force is estimated.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies come down on both feet with shallow and with deep knees and sink by different heights, and on the one foot that is named. A knee past its range is refused. A landing on the back is played on a mat by the high jump of the sport template.

- satisfied: true

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.leap

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A seat that moves lets the body go at an instant, with a push. The velocity of the seat is added by the compiler. The `@todo` there waits for a law that carries this flight between its two supports; until then the compiler refuses it. The `@todo` there waits for a law that carries this flight between its two supports; until then the compiler refuses it.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

That velocity is not asked of the author.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies have to leave a chair with a push, land before it and stand, and a push into its back has to be refused. It stays red until the engine carries the leap.

- satisfied: false

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.rotate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Turns, a held shape and the launch are given. The rate of turning in the shape follows from the time in the air.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The word `straight` leaves the shape out, since it is the body's own.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

One somersault in a tuck and straight, two straight ones and one twist are played by two bodies: the body is turned over where the count says so, and comes down as it left. Half a turn onto the feet is refused.

- satisfied: true

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.takeoff

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The feet, the crouch and the launch are stated. The push that reaches this launch is solved for the legs.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A preferred stroke is only passed on when the author gives one.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies push off for two heights. The jump has to publish `takeoff` before its apex, rise by the stated height, and join push and flight without a gap. Depth and stroke are read from the declaration.

- satisfied: true

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.tether

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An anchor and an elastic cord are named. The fall, the pull of the cord and the rebound are integrated. The `@todo` there waits for a law that carries this flight between its two supports; until then the compiler refuses it. The `@todo` there waits for a law that carries this flight between its two supports; until then the compiler refuses it.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The cord's stretch is not worked out here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The fall of two bodies has to be free for the length of the cord, then to slow and come back up. It stays red until the engine carries the fall.

- satisfied: false
