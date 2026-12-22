# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createHub

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A fixed carrier shows the flange a wheel seats on, the pilot that centres it and a lift point underneath. It stands for a car's corner without suspension or steering.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Flange and pilot run from one part's face to the next along the axle. Their radii belong to a table shared with the wheel, the fastener, the wrench and the jack so that the five fit.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The hub's test stands the seat 0.32 m up, runs the pilot out of the flange's face and turns the lift point down.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWheel

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A rubber tyre and a steel rim are two rings about one axle, with a hook grip on either side and a bore for the hub.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Two authored profiles are turned about the axle in 24 sides, a number chosen to put a corner on the floor and one under each grip. The author measures the mass.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

It rests on the floor in its test, its bore coincides with the hub's seat, and the two grips face outward as mirror images.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createFastener

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One central stem with a hexagonal head holds the wheel in place of a real wheel's ring of nuts. It turns as one piece without advancing, and has no thread.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Stem and head share the axle by a face-to-face connection. The six-sided head is a tube of six segments with an authored radius.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A quarter turn in the test moves the drive's frame with the head and leaves the mount unmoved.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWrench

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hexagonal socket, an extension and a cranked bar form one rigid tool with a drive to mate and a grip to pull.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Reach of the extension is a declared sum: the wheel's width and 45 mm of authored room, less the pilot and the fastener. The engine evaluates it. The bore is the head's radius with 1 mm to spare.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test puts the drive at the origin facing along the axle, raises the bar from the extension's end and finds the grip on the bar at the bar's own thickness.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createJack

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A rack slides up a square guide while the crank turns, through one ratio between the two joints. The teeth of rack and pinion are not drawn, and no load limit is stated.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The saddle's top is declared at the wheel's radius less the carrier's drop, and the rack is a bar from its foot to the saddle's underside, so no length is written for it. The lift per degree is the stated 80 mm rise over 360°.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

At rest the saddle meets the hub's lift point in the test, one turn raises it 0.08 m, and 361° is refused.
