# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createHub

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A carrier shows the turning flange a wheel seats on, the pilot that centres it and a lift point underneath. It stands for a car's corner without suspension or steering, which the car declares itself. Every size is a dimension the author may state, and `REFERENCE` is one authored set of them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Flange and pilot run from one part's face to the next along the axle. The hub reads the wheel's bore and seat as its own dimensions, and rows of the draw report a pilot wider than the bore or longer than the seat is thick. The compiler places the parts and weighs them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The hub's test stands the seat at the wheel's radius, runs the pilot out of the flange's face and turns the lift point down. Others turn the flange, read the mass, build a smaller hub, and report a pilot too wide for the bore and one longer than the seat. The new tests in `AutoMovieArchetypeWheelService.test.ts` were written and not run. Repair: read them in the next CI run.

- satisfied: false

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWheel

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A rubber tyre, a steel rim and the flat seat round the bore are three rings about one axle, with a hook grip on either side. The tyre and the steel divide the stated mass by their materials' densities. The tyre is solid and no air or tread is declared. Repair: declare the tyre in `createWheelServiceWheel.ts` as a carcass round its air.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Three authored profiles are turned about the axle in 24 flat sides. `SEGMENTS` in `createWheelServiceWheel.ts` was chosen so that a corner lies on the floor and one under each grip, so the contact with the floor depends on a drawing count. Repair: the engine needs a ring whose collider is the round surface; the place is tagged.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

It rests on the floor in its test, its bore coincides with the hub's seat, the two grips face outward as mirror images, its mass is read, and a seat no wider than the bore is reported. The new tests in `AutoMovieArchetypeWheelService.test.ts` were written and not run. Repair: read them in the next CI run.

- satisfied: false

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createFastener

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One central stem with a clamping flange and a hexagonal head holds the wheel in place of a real wheel's ring of nuts. The flange lies on the wheel's seat round the bore. The fastener turns as one piece without advancing, and has no thread. Repair: let it advance by a stated pitch in `createWheelServiceFastener.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Stem, flange and head share the axle by face-to-face connections. The head has six sides because a hex has six. Rows of the draw compare the flange with the wheel's bore and seat, which the fastener reads as dimensions of its own.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A quarter turn in the test moves the drive's frame with the head and leaves the mount unmoved. The flange is measured, seats level with the wheel's face, and is reported when it is no wider than the bore or wider than the seat. The mass is read. The new tests in `AutoMovieArchetypeWheelService.test.ts` were written and not run. Repair: read them in the next CI run.

- satisfied: false

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWrench

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hexagonal socket, an extension and a cranked bar form one rigid tool with a drive to mate and a grip to pull. Its sizes are dimensions the author may state.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The fastener, the hub and the wheel are seated on one another as envelopes, and the extension is cast out to a plane that stands off that tyre's face, so no dimension of theirs is added up here. The recess is the hex's radius plus the stated clearance.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test puts the drive at the origin facing along the axle, raises the bar from the extension's end and finds the grip on the bar at the bar's own thickness. A socket without a wall is reported, and the mass is read. The new tests in `AutoMovieArchetypeWheelService.test.ts` were written and not run. Repair: read them in the next CI run.

- satisfied: false

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createJack

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A rack slides up a square guide while the crank turns, through one ratio between the two joints. The teeth of rack and pinion are not drawn, and no load limit is stated. Repair: cut the teeth in `createWheelServiceJack.ts` and take the greatest load as an input.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The saddle's top is cast up from the floor to the lift point of a hub that stands beside it as an envelope, and the rack is a bar from its foot to the saddle's underside, so no length is written for it. The lift per degree is the stated rise of one turn over 360°, and the crank winds until the stated whole lift. Rows of the draw keep the rack in its guide and the shaft in the guide's wall.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

At rest the saddle meets the hub's lift point in the test, one turn raises it by the stated rise, and a jack of three turns reaches its whole lift. A turn past the end is reported, and so are a rack wider than its guide and a lift that leaves it. The mass is read. The new tests in `AutoMovieArchetypeWheelService.test.ts` were written and not run. Repair: read them in the next CI run.

- satisfied: false
