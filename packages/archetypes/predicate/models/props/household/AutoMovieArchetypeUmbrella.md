# src/models/props/household/AutoMovieArchetypeUmbrella.ts#AutoMovieArchetypeUmbrella.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Open and furled, the umbrella has the same shaft, handle, ferrule, runner, ribs, stretchers and cloth. `open` states the angle at which the ribs stand at rest. The compiler finds the runner's place where a stretcher of the stated length reaches its rib, and turns the ribs by a `slider-crank` law from the furled rest and by the taut stretcher from the open one.

What is broken: the cloth is a skin of flat panels between neighboring ribs in `src/internal/handheld-accessories/createUmbrellaArchetype.ts`. It has no weight and does not sag as it closes. It shares the ribs' heat weights, so an umbrella that rests furled may open to a rim a little inside its ribs. The repair waits for a cloth of the compiler that is stretched between moving bars.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The rib's length is an `incline` law from the canopy's radius less the ring of hinges and from the opened droop. Crank and rod are shares of that rib, stated as expressions, and the runner's place and its stop are asked for as a cast and a plane. The author may state the length, the canopy and the mass of any umbrella, and every size, count, angle and color of its build. Today's values are the defaults, and the grip diameter must be given.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests take both catalogued models whole and one of the author's own sizes and build, close the hand on the 120 mm handle and report a grip without a diameter. They check that open and furled rests have the same parts and the same way between them, and that the ribs reach the full canopy. The tests of the two rests and of the author's own umbrella are new and have not run yet, and no picture of the cloth was drawn.

- satisfied: false
